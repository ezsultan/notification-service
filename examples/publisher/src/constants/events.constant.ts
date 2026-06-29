/**
 * Email event constants for use by publisher applications.
 *
 * These MUST match the event names consumed by the Email Service.
 * Copy this file into your application's constants directory.
 */
export const EMAIL_EVENTS = {
  SEND: 'notification.email.send',
  BULK: 'notification.email.bulk',
  TEMPLATE: 'notification.email.template',
} as const;

export type EmailEvent = (typeof EMAIL_EVENTS)[keyof typeof EMAIL_EVENTS];
