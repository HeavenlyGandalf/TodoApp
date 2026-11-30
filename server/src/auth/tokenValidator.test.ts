import { describe, expect, it } from 'vitest';
import { createTokenValidator } from './tokenValidator.js';

const token = 'test-only_Api.Token~+/123==';
const validate = createTokenValidator(token);

describe('Bearer validator', () => {
  it.each([`Bearer ${token}`, `bearer ${token}`, `BEARER ${token}`])(
    'accepts valid header %s',
    (header) => {
      expect(validate(header)).toBe(true);
    }
  );
  it.each([
    undefined,
    [],
    [`Bearer ${token}`],
    '',
    token,
    'Basic abc',
    'Bearer',
    'Bearer ',
    'Bearer wrong',
    'Bearer x'.repeat(1000),
    `Bearer  ${token}`,
    ` Bearer ${token}`,
    `Bearer\t${token}`,
    `Bearer ${token} `,
    `Bearer ${token}\n`,
    `Bearer ${token}, Bearer ${token}`,
    'Bearer abc=def',
  ])('rejects absent, wrong or malformed %j', (header) => {
    expect(validate(header)).toBe(false);
  });
  it.each(['', 'contains whitespace', 'invalid\n', 'secret☃'])(
    'rejects unusable configuration without disclosing it',
    (value) => {
      expect(() => createTokenValidator(value)).toThrow('Invalid API token configuration');
    }
  );
});
