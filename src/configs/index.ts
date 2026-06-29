import AppConfig from './app.config';
import RabbitmqConfig from './rabbitmq.config';
import MailConfig from './mail.config';
import { configValidationSchema } from './config.validation';

export { configValidationSchema };

export default [AppConfig, RabbitmqConfig, MailConfig];
