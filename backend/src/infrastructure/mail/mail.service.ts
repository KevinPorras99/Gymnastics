import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface SendMailOptions {
  to: string;
  subject: string;
  html: string;
  from?: string;
}

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly from: string;

  constructor(private readonly config: ConfigService) {
    this.from = config.get('MAIL_FROM', 'noreply@gymsaas.com');
  }

  async send(options: SendMailOptions): Promise<void> {
    const provider = this.config.get('MAIL_PROVIDER', 'resend');

    if (provider === 'resend') {
      await this.sendWithResend(options);
    } else {
      // Fallback: log in development
      this.logger.log(`[MAIL] To: ${options.to} | Subject: ${options.subject}`);
    }
  }

  private async sendWithResend(options: SendMailOptions): Promise<void> {
    const apiKey = this.config.get('MAIL_API_KEY');
    if (!apiKey) {
      this.logger.warn('MAIL_API_KEY not configured, skipping email send');
      return;
    }
    // Dynamic import so it's not required for local dev without key
    const { Resend } = await import('resend');
    const resend = new Resend(apiKey);
    await resend.emails.send({
      from: options.from ?? this.from,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });
  }

  // ── Templated emails ────────────────────────────────────────────────────

  async sendWelcome(to: string, name: string, gymName: string): Promise<void> {
    await this.send({
      to,
      subject: `Welcome to ${gymName}!`,
      html: `
        <h1>Welcome, ${name}!</h1>
        <p>Your account at <strong>${gymName}</strong> has been created.</p>
        <p>You can now access the member portal to view your membership, QR code, and class schedule.</p>
      `,
    });
  }

  async sendSubscriptionExpiringSoon(to: string, name: string, daysLeft: number, gymName: string): Promise<void> {
    await this.send({
      to,
      subject: `Your membership at ${gymName} expires in ${daysLeft} days`,
      html: `
        <h1>Hi ${name},</h1>
        <p>Your membership at <strong>${gymName}</strong> expires in <strong>${daysLeft} day${daysLeft === 1 ? '' : 's'}</strong>.</p>
        <p>Renew now to keep full access to the gym.</p>
      `,
    });
  }

  async sendPaymentConfirmation(
    to: string, name: string, amountFormatted: string, gymName: string,
  ): Promise<void> {
    await this.send({
      to,
      subject: `Payment confirmed — ${gymName}`,
      html: `
        <h1>Payment confirmed, ${name}!</h1>
        <p>We received your payment of <strong>${amountFormatted}</strong> for your membership at <strong>${gymName}</strong>.</p>
        <p>Thank you!</p>
      `,
    });
  }
}
