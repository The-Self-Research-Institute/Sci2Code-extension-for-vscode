import { randomBytes } from 'node:crypto';

/** Cryptographically random CSP nonce, regenerated for every webview render. */
export function createNonce(): string {
  return randomBytes(18).toString('base64url');
}
