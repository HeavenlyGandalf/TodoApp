import { createHash, timingSafeEqual } from 'node:crypto';

const bearer = /^Bearer ([A-Za-z0-9._~+/-]+=*)$/i;
const digest = (value: string) =>
  Uint8Array.from(createHash('sha256').update(value, 'utf8').digest());

export function createTokenValidator(expectedToken: string) {
  if (!/^[A-Za-z0-9._~+/-]+=*$/.test(expectedToken)) {
    throw new Error('Invalid API token configuration');
  }
  const expected = digest(expectedToken);
  return (authorization: string | string[] | undefined): boolean => {
    if (typeof authorization !== 'string') return false;
    const match = bearer.exec(authorization);
    if (!match) return false;
    // Fixed-size digests avoid both length exceptions and early string comparison.
    return timingSafeEqual(digest(match[1]), expected);
  };
}
