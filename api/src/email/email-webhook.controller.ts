import {
  Controller,
  Post,
  Body,
  Headers,
  HttpCode,
  HttpStatus,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHmac } from 'crypto';

interface ResendWebhookPayload {
  type: string;
  data?: {
    email_id?: string;
    email?: string;
    created_at?: string;
  };
}

@Controller('webhooks/resend')
export class EmailWebhookController {
  private readonly logger = new Logger(EmailWebhookController.name);

  constructor(private config: ConfigService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async handleResendWebhook(
    @Body() payload: ResendWebhookPayload,
    @Headers('resend-signature') signature: string,
  ) {
    const webhookSecret = this.config.get<string>('RESEND_WEBHOOK_SECRET');
    if (!webhookSecret) {
      this.logger.warn('RESEND_WEBHOOK_SECRET not set; accepting webhook without verification');
    } else if (signature) {
      const expectedSignature = createHmac('sha256', webhookSecret)
        .update(JSON.stringify(payload))
        .digest('hex');
      if (signature !== expectedSignature) {
        throw new UnauthorizedException('Invalid webhook signature');
      }
    }

    switch (payload.type) {
      case 'email.sent':
        this.logger.log(`Email sent: ${payload.data?.email_id}`);
        break;
      case 'email.delivered':
        this.logger.log(`Email delivered: ${payload.data?.email_id}`);
        break;
      case 'email.bounced':
        this.logger.warn(`Email bounced: ${payload.data?.email}`);
        await this.handleBounce(payload.data);
        break;
      case 'email.complained':
        this.logger.warn(`Spam complaint: ${payload.data?.email}`);
        await this.handleComplaint(payload.data);
        break;
      case 'email.opened':
      case 'email.clicked':
        break;
      default:
        this.logger.debug(`Unhandled webhook type: ${payload.type}`);
    }

    return { received: true };
  }

  private async handleBounce(_data: ResendWebhookPayload['data']) {
    // TODO: marcar e-mail como inválido na base; notificar usuário por outro canal
  }

  private async handleComplaint(_data: ResendWebhookPayload['data']) {
    // TODO: adicionar à suppression list
  }
}
