/**
 * Notification adapter interface
 *
 * Provides abstraction for sending notifications via different channels.
 * Implementations can be swapped for email, Slack, webhook, etc.
 */

export interface NotificationPayload {
  title: string
  message: string
  metadata?: Record<string, any>
  priority?: 'low' | 'normal' | 'high' | 'urgent'
}

export interface INotificationAdapter {
  /**
   * Send a notification
   */
  send(payload: NotificationPayload): Promise<void>

  /**
   * Validate adapter configuration
   */
  isConfigured(): boolean
}

/**
 * Email notification adapter
 */
export class EmailNotificationAdapter implements INotificationAdapter {
  constructor(private config: { to: string; from?: string }) {}

  async send(payload: NotificationPayload): Promise<void> {
    // TODO: Implement actual email sending (e.g., using SendGrid, SES, etc.)
    console.log('[Email] Sending notification:', {
      to: this.config.to,
      subject: payload.title,
      body: payload.message,
    })
  }

  isConfigured(): boolean {
    return Boolean(this.config.to)
  }
}

/**
 * Slack notification adapter
 */
export class SlackNotificationAdapter implements INotificationAdapter {
  constructor(private webhookUrl: string) {}

  async send(payload: NotificationPayload): Promise<void> {
    // TODO: Implement actual Slack webhook call
    console.log('[Slack] Sending notification:', {
      webhookUrl: this.webhookUrl,
      title: payload.title,
      message: payload.message,
    })

    // Example webhook payload structure:
    // await fetch(this.webhookUrl, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   body: JSON.stringify({
    //     text: payload.title,
    //     blocks: [
    //       {
    //         type: 'section',
    //         text: { type: 'mrkdwn', text: payload.message },
    //       },
    //     ],
    //   }),
    // })
  }

  isConfigured(): boolean {
    return Boolean(this.webhookUrl)
  }
}

/**
 * Webhook notification adapter
 */
export class WebhookNotificationAdapter implements INotificationAdapter {
  constructor(private url: string, private secret?: string) {}

  async send(payload: NotificationPayload): Promise<void> {
    // TODO: Implement actual webhook call
    console.log('[Webhook] Sending notification:', {
      url: this.url,
      payload,
    })

    // await fetch(this.url, {
    //   method: 'POST',
    //   headers: {
    //     'Content-Type': 'application/json',
    //     ...(this.secret ? { 'X-Webhook-Secret': this.secret } : {}),
    //   },
    //   body: JSON.stringify(payload),
    // })
  }

  isConfigured(): boolean {
    return Boolean(this.url)
  }
}

/**
 * Stub/No-op notification adapter for testing
 */
export class StubNotificationAdapter implements INotificationAdapter {
  public sentNotifications: NotificationPayload[] = []

  async send(payload: NotificationPayload): Promise<void> {
    this.sentNotifications.push(payload)
    console.log('[Stub] Notification recorded:', payload.title)
  }

  isConfigured(): boolean {
    return true
  }

  getSentNotifications(): NotificationPayload[] {
    return this.sentNotifications
  }

  reset(): void {
    this.sentNotifications = []
  }
}

/**
 * Multi-channel notification adapter
 */
export class MultiChannelNotificationAdapter implements INotificationAdapter {
  constructor(private adapters: INotificationAdapter[]) {}

  async send(payload: NotificationPayload): Promise<void> {
    const promises = this.adapters
      .filter((adapter) => adapter.isConfigured())
      .map((adapter) => adapter.send(payload))

    await Promise.all(promises)
  }

  isConfigured(): boolean {
    return this.adapters.some((adapter) => adapter.isConfigured())
  }
}
