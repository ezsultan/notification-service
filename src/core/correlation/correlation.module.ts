import { Module } from '@nestjs/common';
import { CorrelationId } from './correlation-id';

@Module({
  providers: [CorrelationId],
  exports: [CorrelationId],
})
export class CorrelationModule {}
