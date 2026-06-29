export const RABBITMQ_EXCHANGES = {
  DEFAULT: 'email.exchange',
  DEAD_LETTER: 'email.dlx',
  RETRY: 'email.retry',
} as const;

export const RABBITMQ_QUEUES = {
  DEFAULT: 'email.queue',
  DEAD_LETTER: 'email.dlq',
  RETRY: 'email.retry.queue',
} as const;

export const RABBITMQ_ROUTING_KEYS = {
  DEFAULT: 'notification.email.*',
  DEAD_LETTER: 'notification.email.dead',
  RETRY: 'notification.email.retry',
} as const;

export const RABBITMQ_EXCHANGE_TYPES = {
  TOPIC: 'topic',
  DIRECT: 'direct',
  FANOUT: 'fanout',
  HEADERS: 'headers',
} as const;

export const RABBITMQ_DEFAULT_OPTIONS = {
  durable: true,
  autoDelete: false,
  persistent: true,
};

export const RABBITMQ_RETRY_OPTIONS = {
  maxAttempts: 3,
  initialDelay: 1000,
  backoffMultiplier: 2,
  maxDelay: 30000,
};
