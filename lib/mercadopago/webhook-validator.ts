import crypto from 'node:crypto';

export interface VerifySignatureOptions {
  signatureHeader: string | null;
  requestIdHeader: string | null;
  dataId: string;
  secret?: string;
  maxAgeMs?: number;
  currentTimeMs?: number;
}

export interface SignatureVerificationResult {
  isValid: boolean;
  reason?:
    | 'MISSING_HEADERS'
    | 'INVALID_SIGNATURE_FORMAT'
    | 'TIMESTAMP_EXPIRED'
    | 'SIGNATURE_MISMATCH'
    | 'MISSING_SECRET';
  timestamp?: number;
}

/**
 * Validates the authenticity and freshness of a Mercado Pago webhook event using HMAC-SHA256.
 *
 * Implements:
 * 1. Signature structure parsing (ts, v1).
 * 2. Replay attack guard (rejects events older or in the future by more than maxAgeMs, default 5 minutes).
 * 3. Exact manifest template matching: `id:[data.id];request-id:[x-request-id];ts:[ts];`.
 * 4. Timing-safe constant-time comparison to prevent timing attacks.
 */
export function verifyMercadoPagoWebhookSignature({
  signatureHeader,
  requestIdHeader,
  dataId,
  secret = process.env.MERCADOPAGO_WEBHOOK_SECRET,
  maxAgeMs = 5 * 60 * 1000, // 5 minutes
  currentTimeMs = Date.now(),
}: VerifySignatureOptions): SignatureVerificationResult {
  if (!secret) {
    return { isValid: false, reason: 'MISSING_SECRET' };
  }

  if (!signatureHeader || !requestIdHeader || !dataId) {
    return { isValid: false, reason: 'MISSING_HEADERS' };
  }

  // Parse key-value pairs from x-signature (e.g. ts=1710000000,v1=abcdef...)
  const parts = signatureHeader.split(',').reduce<Record<string, string>>((acc, item) => {
    const [key, value] = item.trim().split('=');
    if (key && value) {
      acc[key.trim()] = value.trim();
    }
    return acc;
  }, {});

  const tsString = parts['ts'];
  const hash = parts['v1'];

  if (!tsString || !hash) {
    return { isValid: false, reason: 'INVALID_SIGNATURE_FORMAT' };
  }

  const ts = parseInt(tsString, 10);
  if (isNaN(ts) || ts <= 0) {
    return { isValid: false, reason: 'INVALID_SIGNATURE_FORMAT' };
  }

  // Check timestamp freshness (Mercado Pago sends ts in seconds or milliseconds)
  const tsMs = tsString.length >= 13 ? ts : ts * 1000;
  const timeDifference = Math.abs(currentTimeMs - tsMs);

  if (timeDifference > maxAgeMs) {
    return { isValid: false, reason: 'TIMESTAMP_EXPIRED', timestamp: tsMs };
  }

  // Construct official Mercado Pago manifest: id:[data.id];request-id:[x-request-id];ts:[ts];
  const manifest = `id:${dataId};request-id:${requestIdHeader};ts:${tsString};`;

  const computedHash = crypto
    .createHmac('sha256', secret)
    .update(manifest)
    .digest('hex');

  // Perform constant-time buffer comparison
  const hashBuffer = Buffer.from(hash, 'utf8');
  const computedBuffer = Buffer.from(computedHash, 'utf8');

  if (hashBuffer.length !== computedBuffer.length) {
    return { isValid: false, reason: 'SIGNATURE_MISMATCH', timestamp: tsMs };
  }

  const isMatch = crypto.timingSafeEqual(hashBuffer, computedBuffer);

  if (!isMatch) {
    return { isValid: false, reason: 'SIGNATURE_MISMATCH', timestamp: tsMs };
  }

  return { isValid: true, timestamp: tsMs };
}
