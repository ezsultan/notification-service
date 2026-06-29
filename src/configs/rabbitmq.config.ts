import { registerAs } from '@nestjs/config';

export default registerAs(
  'rabbitmq',
  (): Record<string, any> => ({
    url: process.env.RABBITMQ_URL || 'amqp://localhost:5672',
    exchange: process.env.RABBITMQ_EXCHANGE || 'email.exchange',
    queue: process.env.RABBITMQ_QUEUE || 'email.queue',
    routingKey: process.env.RABBITMQ_ROUTING_KEY || 'notification.email.*',
    prefetchCount: process.env.RABBITMQ_PREFETCH_COUNT
      ? parseInt(process.env.RABBITMQ_PREFETCH_COUNT, 10)
      : 10,
    retryAttempts: process.env.RABBITMQ_RETRY_ATTEMPTS
      ? parseInt(process.env.RABBITMQ_RETRY_ATTEMPTS, 10)
      : 3,
    retryDelay: process.env.RABBITMQ_RETRY_DELAY
      ? parseInt(process.env.RABBITMQ_RETRY_DELAY, 10)
      : 1000,
  }),
);
