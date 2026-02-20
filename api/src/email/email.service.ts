import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { Resend } from 'resend';
import { render } from '@react-email/render';
import { AccountConfirmationEmail } from './templates/account-confirmation';
import { PasswordResetEmail } from './templates/password-reset';
import { WelcomeEmail } from './templates/welcome';
import { SecurityAlertEmail } from './templates/security-alert';
import { DocumentSharedEmail } from './templates/document-shared';
import { DataExportReadyEmail } from './templates/data-export-ready';
import { AccountDeletionEmail } from './templates/account-deletion';

@Injectable()
export class EmailService {
  private readonly resend: Resend;
  private readonly fromAddress: string;
  private readonly logger = new Logger(EmailService.name);

  constructor(
    private config: ConfigService,
    @InjectQueue('email') private emailQueue: Queue,
  ) {
    const apiKey = this.config.get<string>('RESEND_API_KEY', '');
    this.resend = new Resend(apiKey);
    this.fromAddress = this.config.get<string>(
      'EMAIL_FROM',
      'PHR Saúde <noreply@example.com>',
    );
  }

  async send(params: {
    to: string | string[];
    subject: string;
    html: string;
    tags?: { name: string; value: string }[];
  }) {
    if (!this.config.get('RESEND_API_KEY')) {
      this.logger.warn('RESEND_API_KEY not set; skipping send');
      return { id: 'skipped' };
    }
    try {
      const { data, error } = await this.resend.emails.send({
        from: this.fromAddress,
        to: params.to,
        subject: params.subject,
        html: params.html,
        tags: params.tags,
      });
      if (error) {
        this.logger.error(`Resend error: ${error.message}`);
        throw new Error(error.message);
      }
      this.logger.log(`Email sent: ${data?.id}`);
      return data;
    } catch (err) {
      this.logger.error('Email send failed', err);
      throw err;
    }
  }

  async sendAccountConfirmation(to: string, name: string, confirmationUrl: string) {
    const html = await render(AccountConfirmationEmail({ name, confirmationUrl }));
    return this.send({
      to,
      subject: 'Confirme sua conta — PHR Saúde',
      html,
      tags: [{ name: 'type', value: 'account-confirmation' }],
    });
  }

  async sendPasswordReset(to: string, name: string, resetUrl: string) {
    const html = await render(PasswordResetEmail({ name, resetUrl }));
    return this.send({
      to,
      subject: 'Redefinição de senha — PHR Saúde',
      html,
      tags: [{ name: 'type', value: 'password-reset' }],
    });
  }

  async sendWelcome(to: string, name: string) {
    const html = await render(WelcomeEmail({ name }));
    return this.send({
      to,
      subject: 'Bem-vindo ao PHR Saúde',
      html,
      tags: [{ name: 'type', value: 'welcome' }],
    });
  }

  async queueAccountConfirmation(to: string, name: string, confirmationUrl: string) {
    await this.emailQueue.add('account-confirmation', {
      to,
      name,
      confirmationUrl,
    });
  }

  async queuePasswordReset(to: string, name: string, resetUrl: string) {
    await this.emailQueue.add('password-reset', { to, name, resetUrl });
  }

  async queueWelcome(to: string, name: string) {
    await this.emailQueue.add('welcome', { to, name });
  }

  async sendSecurityAlert(to: string, name: string, message: string) {
    const html = await render(SecurityAlertEmail({ name, message }));
    return this.send({
      to,
      subject: 'Alerta de segurança — PHR Saúde',
      html,
      tags: [{ name: 'type', value: 'security-alert' }],
    });
  }

  async sendDocumentShared(to: string, name: string, documentTitle: string, shareUrl: string, expiresAt: string) {
    const html = await render(DocumentSharedEmail({ name, documentTitle, shareUrl, expiresAt }));
    return this.send({
      to,
      subject: 'Documento compartilhado — PHR Saúde',
      html,
      tags: [{ name: 'type', value: 'document-shared' }],
    });
  }

  async sendDataExportReady(to: string, name: string, exportedAt: string) {
    const html = await render(DataExportReadyEmail({ name, exportedAt }));
    return this.send({
      to,
      subject: 'Exportação de dados realizada — PHR Saúde',
      html,
      tags: [{ name: 'type', value: 'data-export-ready' }],
    });
  }

  async sendAccountDeletion(to: string, name: string) {
    const html = await render(AccountDeletionEmail({ name }));
    return this.send({
      to,
      subject: 'Solicitação de exclusão de conta — PHR Saúde',
      html,
      tags: [{ name: 'type', value: 'account-deletion' }],
    });
  }

  async queueSecurityAlert(to: string, name: string, message: string) {
    await this.emailQueue.add('security-alert', { to, name, message });
  }

  async queueDocumentShared(to: string, name: string, documentTitle: string, shareUrl: string, expiresAt: string) {
    await this.emailQueue.add('document-shared', {
      to,
      name,
      documentTitle,
      shareUrl,
      expiresAt,
    });
  }

  async queueDataExportReady(to: string, name: string, exportedAt: string) {
    await this.emailQueue.add('data-export-ready', { to, name, exportedAt });
  }

  async queueAccountDeletion(to: string, name: string) {
    await this.emailQueue.add('account-deletion', { to, name });
  }
}