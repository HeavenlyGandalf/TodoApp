import { expect, it } from 'vitest';
import { isValidRunId, isValidTitle } from './taskValidation';
it('matches server title Unicode codepoints and trim boundaries', () => {
  for (const value of ['', '  ', '\u0000', '😀'.repeat(201)])
    expect(isValidTitle(value)).toBe(false);
  for (const value of [' a ', '😀'.repeat(200)]) expect(isValidTitle(value)).toBe(true);
});
it('enforces exact runId ASCII and length boundaries', () => {
  for (const value of ['', 'x'.repeat(65), 'я', 'a b', 'a\n'])
    expect(isValidRunId(value)).toBe(false);
  for (const value of ['x', 'x'.repeat(64), 'a-Z_09']) expect(isValidRunId(value)).toBe(true);
});
