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
      content: { language: 'javascript' },
    });
    expect(classifyPastedText('Remember this')).toEqual({
      type: 'note',
      content: { text: 'Remember this' },
    });
  });

  it.each([
    ["import React from 'react';\nexport default App;", 'javascript'],
    ['interface User {\n  name: string;\n}', 'typescript'],
    ['const id: string = "a";\nexport { id };', 'typescript'],
    ['from pathlib import Path\nprint(Path.cwd())', 'python'],
    ['def greet(name):\n    return name', 'python'],
    ['package main\n\nfunc main() {}', 'go'],
    ['SELECT id, name\nFROM users;', 'sql'],
    ['.card {\n  color: red;\n}', 'css'],
    ['<div class="card">\n  Hi\n</div>', 'html'],
    ['{\n  "name": "nook"\n}', 'json'],
    ['#!/bin/bash\necho "hi"', 'bash'],
  ])('infers %j as %s', (code, language) => {
    expect(classifyPastedText(code)).toMatchObject({
      type: 'code',
      content: { language },
    });
  });

  it.each(['hello', 'Remember to call back', 'e.g.', 'TODO:'])(
    'keeps %j as a note rather than a link',
    (text) => {
      expect(classifyPastedText(text)).toMatchObject({ type: 'note' });
    },
  );

  it.each(['https://localhost:5500/app', 'docs.example.org/guide'])(
    'pastes %j as a link',
    (text) => {
      expect(classifyPastedText(text)).toMatchObject({ type: 'link' });
    },
  );

  it('does not create a block for empty clipboard text', () => {
    expect(classifyPastedText('   ')).toBeNull();
  });
});
