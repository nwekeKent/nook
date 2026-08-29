import { renderMarkdown } from './markdown';

describe('renderMarkdown', () => {
  it('renders markdown to sanitized HTML', () => {
    const html = renderMarkdown('# Heading\n\nSome **bold** and _italic_.');

    expect(html).toContain('<h1');
    expect(html).toContain('<strong>bold</strong>');
    expect(html).toContain('<em>italic</em>');
  });

  it('strips unsafe HTML', () => {
    const html = renderMarkdown('text <script>alert(1)</script>');

    expect(html).not.toContain('<script');
    expect(html).toContain('text');
  });

  it('renders lists', () => {
    const html = renderMarkdown('- one\n- two');

    expect(html).toContain('<ul');
    expect(html).toContain('<li>one</li>');
  });
});
