import { normalizeHttpUrl } from './url';

describe('normalizeHttpUrl', () => {
  it('normalizes bare domains and preserves secure URLs', () => {
    expect(normalizeHttpUrl('example.com/path')).toEqual({
      url: 'https://example.com/path',
      error: null,
    });
    expect(normalizeHttpUrl('https://example.com/')).toEqual({
      url: 'https://example.com/',
      error: null,
    });
  });

  it('rejects unsafe and malformed protocols', () => {
    expect(normalizeHttpUrl('javascript:alert(1)').url).toBeNull();
    expect(normalizeHttpUrl('file:///etc/passwd').url).toBeNull();
    expect(normalizeHttpUrl('https://').url).toBeNull();
    expect(normalizeHttpUrl('Remember to call back').url).toBeNull();
    expect(normalizeHttpUrl('https://bad%20host.com').url).toBeNull();
  });
});
