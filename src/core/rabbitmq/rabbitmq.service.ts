import { Injectable, OnApplicationShutdown } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';
import { LoggerService } from '../logger/logger.service';
import { CorrelationId } from '../correlation/correlation-id';
import {
  RABBITMQ_DEFAULT_OPTIONS,
  RABBITMQ_EXCHANGE_TYPES,
} from '../constants/rabbitmq.constant';

export interface PublishOptions {
  exchange?: string;
  routingKey: string;
  headers?: Record<string, any>;
  correlationId?: string;
  persistent?: boolean;
}

export interface ConsumeOptions {
  queue: string;
  exchange?: string;
  routingKey?: string;
  exchangeType?: string;
  prefetchCount?: number;
  onMessage: (msg: amqp.ConsumeMessage) => Promise<void>;
}

@Injectable()
export class RabbitMQService implements OnApplicationShutdown {
  private channelModel: amqp.ChannelModel | null = null;
  private channel: amqp.Channel | null = null;
  private readonly url: string;
  private readonly defaultExchange: string;
  private readonly prefetchCount: number;
  private isConnected = false;

  constructor(
    private readonly configService: ConfigService,
    private readonly logger: LoggerService,
  ) {
    this.url = this.configService.get<string>('rabbitmq.url')!;
    this.defaultExchange = this.configService.get<string>('rabbitmq.exchange')!;
    this.prefetchCount = this.configService.get<number>('rabbitmq.prefetchCount')!;
  }

  async onApplicationShutdown(): Promise<void> {
    await this.disconnect();
  }

  getChannel(): amqp.Channel | null {
    return this.channel;
  }

  isConnectedStatus(): boolean {
    return this.isConnected;
  }

  async connect(): Promise<void> {
    if (this.isConnected) return;

    try {
      this.channelModel = await amqp.connect(this.url);

      this.channelModel.on('error', (error: Error) => {
        this.logger.error('RabbitMQ connection error', error.message, 'RabbitMQService');
        this.isConnected = false;
      });

      this.channelModel.on('close', () => {
        this.logger.warn('RabbitMQ connection closed', 'RabbitMQService');
        this.isConnected = false;
      });

      this.channel = await this.channelModel.createChannel();

      this.channel.on('error', (error: Error) => {
        this.logger.error('RabbitMQ channel error', error.message, 'RabbitMQService');
        this.isConnected = false;
      });

      this.channel.on('close', () => {
        this.logger.warn('RabbitMQ channel closed', 'RabbitMQService');
        this.isConnected = false;
      });

      await this.channel.prefetch(this.prefetchCount);
      this.isConnected = true;
      this.logger.log('RabbitMQ connected successfully', 'RabbitMQService');
    } catch (error) {
      this.isConnected = false;
      this.logger.error(
        'Failed to connect to RabbitMQ',
        (error as Error).message,
        'RabbitMQService',
      );
      throw error;
    }
  }

  async assertExchange(
    exchange: string,
    type: string = RABBITMQ_EXCHANGE_TYPES.TOPIC,
    options: amqp.Options.AssertExchange = RABBITMQ_DEFAULT_OPTIONS,
  ): Promise<void> {
    await this.ensureConnection();
    await this.channel!.assertExchange(exchange, type, options);
  }

  async assertQueue(
    queue: string,
    options: amqp.Options.AssertQueue = RABBITMQ_DEFAULT_OPTIONS,
  ): Promise<amqp.Replies.AssertQueue> {
    await this.ensureConnection();
    return this.channel!.assertQueue(queue, options);
  }

  async bindQueue(
    queue: string,
    exchange: string,
    routingKey: string,
  ): Promise<void> {
    await this.ensureConnection();
    await this.channel!.bindQueue(queue, exchange, routingKey);
  }

  async publish(options: PublishOptions): Promise<boolean> {
    await this.ensureConnection();

    const exchange = options.exchange || this.defaultExchange;
    const correlationId =
      options.correlationId || CorrelationId.get() || CorrelationId.generate();

    const buffer = Buffer.from(
      JSON.stringify({
        data: options.routingKey,
        metadata: {
          correlationId,
          timestamp: new Date().toISOString(),
        },
      }),
    );

    const result = this.channel!.publish(exchange, options.routingKey, buffer, {
      headers: {
        'x-correlation-id': correlationId,
        ...options.headers,
      },
      persistent: options.persistent ?? true,
    });

    this.logger.debug(
      `Published message to ${exchange}[${options.routingKey}]`,
      'RabbitMQService',
    );

    return result;
  }

  async publishEvent(
    exchange: string,
    routingKey: string,
    payload: Record<string, any>,
  ): Promise<boolean> {
    await this.ensureConnection();

    const correlationId = CorrelationId.get() || CorrelationId.generate();

    const buffer = Buffer.from(
      JSON.stringify({
        ...payload,
        metadata: {
          correlationId,
          event: routingKey,
          timestamp: new Date().toISOString(),
        },
      }),
    );

    const result = this.channel!.publish(exchange, routingKey, buffer, {
      headers: {
        'x-correlation-id': correlationId,
        'x-event-name': routingKey,
      },
      persistent: true,
    });

    this.logger.debug(
      `Published event ${routingKey} to ${exchange}`,
      'RabbitMQService',
    );

    return result;
  }

  async consume(options: ConsumeOptions): Promise<void> {
    await this.ensureConnection();

    const exchange = options.exchange || this.defaultExchange;
    const exchangeType = options.exchangeType || RABBITMQ_EXCHANGE_TYPES.TOPIC;

    // Assert main exchange
    await this.assertExchange(exchange, exchangeType);

    // Assert dead letter exchange
    const dlx = `${exchange}.dlx`;
    await this.assertExchange(dlx, RABBITMQ_EXCHANGE_TYPES.DIRECT);

    // Assert queue with dead letter configuration
    const queueOptions: amqp.Options.AssertQueue = {
      ...RABBITMQ_DEFAULT_OPTIONS,
      arguments: {
        'x-dead-letter-exchange': dlx,
        'x-dead-letter-routing-key': `${options.queue}.dead`,
      },
    };

    await this.assertQueue(options.queue, queueOptions);

    // Assert dead letter queue
    const dlq = `${options.queue}.dlq`;
    await this.assertQueue(dlq, RABBITMQ_DEFAULT_OPTIONS);
    await this.bindQueue(dlq, dlx, `${options.queue}.dead`);

    if (options.routingKey) {
      await this.bindQueue(options.queue, exchange, options.routingKey);
    }

    if (options.prefetchCount) {
      await this.channel!.prefetch(options.prefetchCount);
    }

    await this.channel!.consume(
      options.queue,
      async (msg) => {
        if (!msg) return;

        const correlationId =
          msg.properties.headers?.['x-correlation-id'] || CorrelationId.generate();

        CorrelationId.run(correlationId, async () => {
          try {
            await options.onMessage(msg);
            this.channel!.ack(msg);
          } catch (error) {
            this.logger.error(
              `Failed to process message from ${options.queue}`,
              (error as Error).message,
              'RabbitMQService',
            );
            // nack without requeue - sends to DLX/DLQ
            this.channel!.nack(msg, false, false);
          }
        });
      },
      { noAck: false },
    );

    this.logger.log(
      `Consumer registered for queue: ${options.queue} with DLQ setup`,
      'RabbitMQService',
    );
  }

  async disconnect(): Promise<void> {
    try {
      if (this.channel) {
        await this.channel.close();
        this.channel = null;
      }
      if (this.channelModel) {
        await this.channelModel.close();
        this.channelModel = null;
      }
      this.isConnected = false;
      this.logger.log('RabbitMQ disconnected', 'RabbitMQService');
    } catch (error) {
      this.logger.error(
        'Error disconnecting RabbitMQ',
        (error as Error).message,
        'RabbitMQService',
      );
    }
  }

  private async ensureConnection(): Promise<void> {
    if (!this.isConnected || !this.channel) {
      await this.connect();
    }
  }
}
