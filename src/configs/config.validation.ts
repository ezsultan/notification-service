import * as Joi from 'joi';

export const configValidationSchema = Joi.object({
  // App
  APP_ENV: Joi.string().valid('dev', 'staging', 'prod').default('dev'),
  APP_NAME: Joi.string().default('email-service'),
  APP_HOST: Joi.string().default('0.0.0.0'),
  APP_PORT: Joi.number().port().default(3000),

  // RabbitMQ
  RABBITMQ_URL: Joi.string().uri().default('amqp://localhost:5672'),
  RABBITMQ_EXCHANGE: Joi.string().default('email.exchange'),
  RABBITMQ_QUEUE: Joi.string().default('email.queue'),
  RABBITMQ_ROUTING_KEY: Joi.string().default('notification.email.*'),
  RABBITMQ_PREFETCH_COUNT: Joi.number().min(1).max(100).default(10),
  RABBITMQ_RETRY_ATTEMPTS: Joi.number().min(1).max(10).default(3),
  RABBITMQ_RETRY_DELAY: Joi.number().min(100).default(1000),

  // SMTP
  SMTP_HOST: Joi.string().default('smtp.gmail.com'),
  SMTP_PORT: Joi.number().port().default(587),
  SMTP_USER: Joi.string().optional(),
  SMTP_PASS: Joi.string().optional(),
  SMTP_FROM: Joi.string().email().default('noreply@example.com'),
});
