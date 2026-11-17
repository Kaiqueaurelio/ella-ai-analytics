import { describe, it, expect } from 'vitest';
import { splitForSpeech } from './voice';

describe('splitForSpeech', () => {
  it('keeps every chunk at or under the limit for normal sentences', () => {
    const t = 'Olá. '.repeat(200);
    expect(splitForSpeech(t, 280).every((c) => c.length <= 280)).toBe(true);
  });
  it('splits two long sentences into two chunks', () => {
    const a = 'a'.repeat(200) + '.';
    expect(splitForSpeech(`${a} ${a}`, 280)).toHaveLength(2);
  });
});
