import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { NestExpressApplication } from '@nestjs/platform-express';
import { CoreModule } from './core/core.module';
import { LoggerService } from './core/logger/logger.service';
import { RabbitMQService } from './core/rabbitmq/rabbitmq.service';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(CoreModule);

  const configService = app.get(ConfigService);
  const logger = await app.resolve(LoggerService);

  const env: string = configService.get<string>('app.appEnv');
  const appName: string = configService.get<string>('app.appName');
  const host = configService.get('app.host');
  const port = configService.get('app.port.api');

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Setup RabbitMQ connection and infrastructure
  const rabbitmqUrl = configService.get<string>('rabbitmq.url');
  const rabbitmqExchange = configService.get<string>('rabbitmq.exchange');
  const rabbitmqQueue = configService.get<string>('rabbitmq.queue');
  const rabbitmqRoutingKey = configService.get<string>('rabbitmq.routingKey');
  const rabbitmqPrefetchCount = configService.get<number>('rabbitmq.prefetchCount');

  // Initialize RabbitMQ service for exchange/queue setup
  const rabbitMQService = app.get(RabbitMQService);
  try {
    await rabbitMQService.connect();

    // Set up the topic exchange, queue, and binding
    await rabbitMQService.assertExchange(rabbitmqExchange, 'topic');
    await rabbitMQService.assertQueue(rabbitmqQueue, {
      durable: true,
      autoDelete: false,
      arguments: {
        'x-dead-letter-exchange': `${rabbitmqExchange}.dlx`,
        'x-dead-letter-routing-key': `${rabbitmqQueue}.dead`,
      },
    });
    await rabbitMQService.bindQueue(rabbitmqQueue, rabbitmqExchange, rabbitmqRoutingKey);

    // Set up dead letter infrastructure
    await rabbitMQService.assertExchange(`${rabbitmqExchange}.dlx`, 'direct');
    await rabbitMQService.assertQueue(`${rabbitmqQueue}.dlq`, {
      durable: true,
      autoDelete: false,
    });
    await rabbitMQService.bindQueue(`${rabbitmqQueue}.dlq`, `${rabbitmqExchange}.dlx`, `${rabbitmqQueue}.dead`);

    logger.log('RabbitMQ infrastructure initialized', 'Bootstrap');
  } catch (error) {
    logger.error(
      'RabbitMQ connection failed - service will retry on demand',
      (error as Error).message,
      'Bootstrap',
    );
  }

  // Connect NestJS microservice for EventPattern decorators
  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: {
      urls: [rabbitmqUrl],
      queue: rabbitmqQueue,
      queueOptions: {
        durable: true,
      },
      prefetchCount: rabbitmqPrefetchCount,
      noAck: false,
      persistent: true,
    },
  });

  // Start microservices
  await app.startAllMicroservices();
  logger.log('RabbitMQ microservice consumer started', 'Bootstrap');

  // Start HTTP server (only for health check)
  await app.listen(port, host);
  const appUrl = await app.getUrl();

  logger.log(`APP NAME: ${appName}`);
  logger.log(`ENVIRONMENT: ${env}`);
  logger.log(`RUNNING ON: ${appUrl}`);
  logger.log('READY: Waiting for email events via RabbitMQ');
}
bootstrap();
