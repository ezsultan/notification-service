# Email Service

A **production-ready, stateless, event-driven email worker** built with [NestJS](https://nestjs.com/).

This service is responsible **only** for sending emails. It communicates exclusively through RabbitMQ, never exposes REST APIs (except health checks), never connects to any application database, and never contains business logic.

## Architecture

```
Publisher Application
        │
        ▼  (RabbitMQ Event: notification.email.*)
┌─────────────────────┐
│   RabbitMQ Broker   │
│  ┌───────────────┐  │
│  │  email.queue  │  │
│  └───────┬───────┘  │
└──────────┼──────────┘
           ▼
┌───────────────────────┐
│   Email Service       │
│                       │
│  EventPattern ─► DTO  │
│       │              │
│       ▼              │
│  Validate Payload    │
│       │              │
│       ▼              │
│  Render Template     │
│       │              │
│       ▼              │
│  Send via SMTP       │
│       │              │
│       ▼              │
│  ACK / NACK Message  │
└───────────────────────┘
```

## Features

- **Stateless** — No database, no business state, no email history. Every event is processed independently.
- **Event-Driven** — Consumes RabbitMQ events via `@EventPattern()`. Never uses `@MessagePattern()`.
- **Horizontally Scalable** — Run multiple instances without synchronization. No code changes required.
- **Dead Letter Queue Ready** — Failed messages are routed to DLX/DLQ for later inspection.
- **Retry Friendly** — Manual ACK, unacknowledged messages are re-queued or dead-lettered.
- **SMTP Connection Pooling** — Reuses connections for high throughput.
- **Handlebars Templates** — Dynamic email template rendering with caching.
- **Correlation ID** — Propagates correlation ID across the entire request lifecycle.
- **Structured Logging** — Every step is logged with correlation ID, processing time, and context.
- **Configurable** — All settings via environment variables with Joi validation.
- **Docker Ready** — Multi-stage Dockerfile + docker-compose with RabbitMQ and MailHog.

## Tech Stack

| Component | Technology |
|-----------|-----------|
| Runtime | Node.js 18+ |
| Framework | NestJS 9 |
| Message Broker | RabbitMQ 3.12+ |
| Email Transport | Nodemailer (SMTP) |
| Templates | Handlebars |
| Validation | class-validator + Joi |
| Logging | NestJS Logger with Correlation ID |
| Containerization | Docker + docker-compose |

## Project Structure

```
src/
├── apis/
│   └── email/
│       ├── dto/
│       │   ├── send-email.dto.ts
│       │   └── bulk-email.dto.ts
│       ├── email.controller.ts    # EventPattern consumers
│       ├── email.service.ts       # Email processing logic
│       └── email.module.ts
├── common/
├── configs/
│   ├── app.config.ts
│   ├── rabbitmq.config.ts
│   ├── mail.config.ts
│   ├── config.validation.ts       # Joi validation schema
│   └── index.ts
├── core/
│   ├── core.module.ts
│   ├── constants/
│   │   ├── events.constant.ts
│   │   └── rabbitmq.constant.ts
│   ├── correlation/
│   │   ├── correlation-id.ts      # AsyncLocalStorage-based
│   │   └── correlation.module.ts
│   ├── health/
│   │   ├── health.controller.ts   # GET /health
│   │   ├── health.service.ts
│   │   └── health.module.ts
│   ├── logger/
│   │   ├── logger.service.ts      # Structured logging with correlation ID
│   │   └── logger.module.ts
│   ├── mail/
│   │   ├── mail.interface.ts
│   │   ├── mail.module.ts
│   │   ├── index.ts
│   │   └── providers/
│   │       └── smtp-mail.provider.ts
│   └── rabbitmq/
│       ├── rabbitmq.service.ts    # Reusable RabbitMQ infrastructure
│       └── rabbitmq.module.ts
├── providers/
│   └── template/
│       ├── template.service.ts    # Handlebars rendering with caching
│       └── template.module.ts
├── utils/
└── main.ts
templates/
├── welcome.hbs
├── otp.hbs
├── reset-password.hbs
└── verification.hbs
```

## Event Naming

Follows `domain.event.action` convention:

| Event | Purpose |
|-------|---------|
| `notification.email.send` | Send a single email |
| `notification.email.bulk` | Send multiple emails |
| `notification.email.template` | Send a templated email |

## Event Payload

### Send Email

```json
{
  "to": ["user@example.com"],
  "subject": "Welcome",
  "template": "welcome",
  "context": {
    "name": "John Doe",
    "otp": "123456"
  },
  "cc": [],
  "bcc": [],
  "replyTo": "",
  "attachments": []
}
```

### Bulk Email

```json
{
  "emails": [
    {
      "to": ["user1@example.com"],
      "subject": "Welcome",
      "template": "welcome",
      "context": { "name": "User 1" }
    },
    {
      "to": ["user2@example.com"],
      "subject": "Welcome",
      "template": "welcome",
      "context": { "name": "User 2" }
    }
  ]
}
```

## Getting Started

### Prerequisites

- Node.js 18+
- RabbitMQ 3.12+ (or Docker)
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit .env with your configuration
```

### Development (Local)

```bash
# Start dependencies (RabbitMQ, MailHog)
docker compose up -d rabbitmq mailhog

# Start the service
npm run start:dev
```

### Development (Full Docker)

```bash
docker compose up --build
```

### Configuration

All configuration is via environment variables (see `.env.example`):

| Variable | Description | Default |
|----------|-------------|---------|
| `APP_ENV` | Environment (dev/staging/prod) | `dev` |
| `APP_PORT` | HTTP port (health check) | `3000` |
| `RABBITMQ_URL` | RabbitMQ connection URL | `amqp://localhost:5672` |
| `RABBITMQ_EXCHANGE` | Exchange name | `email.exchange` |
| `RABBITMQ_QUEUE` | Queue name | `email.queue` |
| `RABBITMQ_ROUTING_KEY` | Binding routing key | `notification.email.*` |
| `RABBITMQ_PREFETCH_COUNT` | Concurrent message prefetch | `10` |
| `SMTP_HOST` | SMTP server hostname | `smtp.gmail.com` |
| `SMTP_PORT` | SMTP port | `587` |
| `SMTP_USER` | SMTP username | — |
| `SMTP_PASS` | SMTP password | — |
| `SMTP_FROM` | Default from address | `noreply@example.com` |

### Health Check

```
GET /health
```

Response:

```json
{
  "status": "ok",
  "details": {
    "application": { "status": "ok" },
    "rabbitmq": { "status": "ok" },
    "smtp": { "status": "ok" }
  },
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## How to Publish Events

See [examples/publisher/](examples/publisher/) for a complete example.

In your NestJS application:

```typescript
// Inject RabbitMQService
await this.rabbitMQService.publishEvent(
  'email.exchange',
  'notification.email.send',
  {
    to: ['user@example.com'],
    subject: 'Welcome',
    template: 'welcome',
    context: { name: 'John Doe' },
  },
);
```

## Horizontal Scaling

This service is **designed for horizontal scaling**:

- **Stateless**: No shared state between instances
- **Event-Driven**: RabbitMQ distributes messages across consumers
- **No Database**: No connection limits or contention
- **Prefetch Control**: Configurable prefetch count prevents overload
- **Connection Pooling**: SMTP connections are pooled per instance

To scale, simply run more instances:

```bash
docker compose up --scale email-service=3
```

## Message Flow & Error Handling

1. Publisher sends event to RabbitMQ exchange
2. RabbitMQ routes to `email.queue` based on routing key
3. Email Service's `@EventPattern()` consumer picks up the message
4. Payload is validated using `class-validator`
5. Invalid payloads throw, message is NACK'd → DLQ
6. Valid payloads are processed (template render → SMTP send)
7. On success: message is ACK'd
8. On failure: message is NACK'd (no requeue) → DLQ
9. Service never crashes — all errors are caught and logged

## Docker

```bash
# Build
docker build -t email-service .

# Run with dependencies
docker compose up
```

## Production Recommendations

1. **Use a managed RabbitMQ** (CloudAMQP, RabbitMQ on AWS/GCP/Azure)
2. **Use a production SMTP provider** (Amazon SES, SendGrid, Mailgun, Resend)
3. **Monitor DLQ** — set up alerts when messages land in the dead letter queue
4. **Set resource limits** in Docker/Kubernetes
5. **Configure prefetch count** based on email sending throughput
6. **Use liveness/readiness probes** pointing to `GET /health`
7. **Enable structured logging** and ship logs to a centralized system
8. **Set up metrics** for queue depth, processing time, success/failure rates

## Testing Strategy

### Unit Tests

- **RabbitMQService**: Mock amqplib, test connect/publish/consume
- **LoggerService**: Test correlation ID injection
- **TemplateService**: Test Handlebars rendering with mock templates
- **EmailService**: Mock MailService and TemplateService
- **HealthService**: Test all check scenarios

### Integration Tests

- **EmailController**: Test EventPattern handlers with mock payloads
- **DTO Validation**: Test valid and invalid payloads with class-validator
- **End-to-End**: Use docker-compose with RabbitMQ and MailHog

### Running Tests

```bash
# Unit tests
npm test

# Test coverage
npm run test:cov

# E2E tests
npm run test:e2e
```
