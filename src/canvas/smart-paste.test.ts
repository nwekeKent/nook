import { classifyPastedText } from './smart-paste';

describe('classifyPastedText', () => {
  it('classifies URLs, likely code, and plain text', () => {
    expect(classifyPastedText('example.com')).toMatchObject({
      type: 'link',
      content: { url: 'https://example.com/' },
    });
    expect(
      classifyPastedText('const answer = 42;\nconsole.log(answer);'),
    ).toMatchObject({
      type: 'code',
      content: { language: 'typescript' },
    });
    expect(classifyPastedText('Remember this')).toEqual({
      type: 'note',
      content: { text: 'Remember this' },
    });
  });

  it('does not create a block for empty clipboard text', () => {
    expect(classifyPastedText('   ')).toBeNull();
  });
});
