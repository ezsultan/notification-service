import { IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { SendEmailDto } from './send-email.dto';

export class BulkEmailDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SendEmailDto)
  emails: SendEmailDto[];
}
