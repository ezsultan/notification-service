export const EMAIL_EVENTS = {
  SEND: 'notification.email.send',
  BULK: 'notification.email.bulk',
  TEMPLATE: 'notification.email.template',
} as const;

export type EmailEvent = (typeof EMAIL_EVENTS)[keyof typeof EMAIL_EVENTS];
