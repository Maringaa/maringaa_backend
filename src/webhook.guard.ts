import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';

/**
 * Verifies an HMAC-SHA256 signature in constant time.
 */
export function verifyWebhookSignature(
  payload: string,
  signature: string | undefined,
  secret: string,
): boolean {
  if (!signature || !secret) {
    return false;
  }
  const expected = createHmac('sha256', secret).update(payload).digest('hex');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) {
    return false;
  }
  return timingSafeEqual(sigBuf, expBuf);
}

/**
 * NestJS guard validating `X-Maringa-Signature` on inbound webhook requests.
 */
@Injectable()
export class WebhookSignatureGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      body?: unknown;
    }>();
    const secret = process.env.WEBHOOK_SECRET || '';
    const signature = req.headers['x-maringa-signature'];
    const rawBody =
      typeof req.body === 'string' ? req.body : JSON.stringify(req.body ?? {});

    if (!verifyWebhookSignature(rawBody, signature, secret)) {
      throw new UnauthorizedException('Invalid webhook HMAC signature.');
    }
    return true;
  }
}
