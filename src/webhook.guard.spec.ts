import { createHmac } from 'crypto';
import { UnauthorizedException } from '@nestjs/common';
import { WebhookSignatureGuard, verifyWebhookSignature } from './webhook.guard';

describe('WebhookSignatureGuard', () => {
  const secret = 'test_webhook_secret';

  it('accepts a valid HMAC-SHA256 signature', () => {
    const payload = JSON.stringify({ event: 'payments.intent.settled' });
    const sig = createHmac('sha256', secret).update(payload).digest('hex');

    expect(verifyWebhookSignature(payload, sig, secret)).toBe(true);
  });

  it('rejects an invalid or missing signature', () => {
    const payload = JSON.stringify({ event: 'payments.intent.settled' });

    expect(verifyWebhookSignature(payload, 'deadbeef', secret)).toBe(false);
    expect(verifyWebhookSignature(payload, undefined, secret)).toBe(false);
  });

  it('throws UnauthorizedException in guard when signature header fails', () => {
    process.env.WEBHOOK_SECRET = secret;
    const guard = new WebhookSignatureGuard();
    const mockCtx = {
      switchToHttp: () => ({
        getRequest: () => ({
          headers: { 'x-maringa-signature': 'invalid' },
          body: { amount: 100 },
        }),
      }),
    } as any;

    expect(() => guard.canActivate(mockCtx)).toThrow(UnauthorizedException);
  });
});
