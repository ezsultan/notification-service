import { registerAs } from '@nestjs/config';

export default registerAs(
  'app',
  (): Record<string, any> => ({
    appEnv: process.env.APP_ENV || 'dev',
    host: process.env.APP_HOST || '0.0.0.0',
    port: {
      api: parseInt(process.env.APP_PORT, 10) || 3000,
    },
    appName: process.env.APP_NAME || 'email-service',
  }),
);
