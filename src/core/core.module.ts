import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import Configs, { configValidationSchema } from 'src/configs/index';
import { LoggerModule } from './logger/logger.module';
import { CorrelationModule } from './correlation/correlation.module';
import { RabbitMQModule } from './rabbitmq/rabbitmq.module';
import { MailModule } from './mail/mail.module';
import { HealthModule } from './health/health.module';
import { TemplateModule } from '../providers/template/template.module';
import { EmailModule } from 'src/apis/email/email.module';

@Module({
  controllers: [],
  providers: [],
  imports: [
    ConfigModule.forRoot({
      load: Configs,
      validationSchema: configValidationSchema,
      validationOptions: {
        allowUnknown: true,
        abortEarly: true,
      },
      ignoreEnvFile: false,
      isGlobal: true,
      cache: true,
      envFilePath: ['.env'],
    }),
    LoggerModule,
    CorrelationModule,
    RabbitMQModule,
    MailModule.forRoot(),
    TemplateModule,
    EmailModule,
    HealthModule,
  ],
})
export class CoreModule {}
