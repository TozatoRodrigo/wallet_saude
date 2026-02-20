import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EmailService } from './email.service';

@Processor('email')
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  constructor(private email: EmailService) {
    super();
  }

  async process(job: Job) {
    this.logger.log(`Processing job ${job.id}: ${job.name}`);
    const { name, data } = job;

    switch (name) {
      case 'account-confirmation':
        return this.email.sendAccountConfirmation(
          data.to,
          data.name,
          data.confirmationUrl,
        );
      case 'password-reset':
        return this.email.sendPasswordReset(data.to, data.name, data.resetUrl);
      case 'welcome':
        return this.email.sendWelcome(data.to, data.name);
      case 'security-alert':
        return this.email.sendSecurityAlert(data.to, data.name, data.message);
      case 'document-shared':
        return this.email.sendDocumentShared(
          data.to,
          data.name,
          data.documentTitle,
          data.shareUrl,
          data.expiresAt,
        );
      case 'data-export-ready':
        return this.email.sendDataExportReady(data.to, data.name, data.exportedAt);
      case 'account-deletion':
        return this.email.sendAccountDeletion(data.to, data.name);
      default:
        this.logger.warn(`Unknown job type: ${name}`);
    }
  }
}