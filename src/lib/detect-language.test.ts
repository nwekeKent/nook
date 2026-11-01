import { detectLanguage } from './detect-language';

describe('detectLanguage', () => {
  it.each([
    ['{\n  "name": "nook"\n}', 'json'],
    ['<?php\necho "hi";', 'php'],
    ['<div class="card">\n  Hi\n</div>', 'html'],
    ['#!/bin/bash\necho "hi"', 'bash'],
    ['# Title\n\n- one\n- two', 'markdown'],
    ['```ts\nconst a = 1;\n```', 'markdown'],
    ['package main\n\nfunc main() {}', 'go'],
    ['SELECT id, name\nFROM users;', 'sql'],
    ['def greet(name):\n    return name', 'python'],
    ['fn main() {\n    let mut x = 1;\n}', 'rust'],
    ['public class App {\n  public static void main() {}\n}', 'java'],
    ['#include <iostream>\nint main() { std::cout << 1; }', 'cpp'],
    ['#include <stdio.h>\nint main() { printf("hi"); }', 'c'],
    ['def hello\n  puts "hi"\nend', 'ruby'],
    ['const App = () => {\n  return <div>Hi</div>;\n};', 'jsx'],
    [
      'const App = (props: { name: string }) => {\n  return <div>Hi</div>;\n};',
      'tsx',
    ],
    ['interface User {\n  name: string;\n}', 'typescript'],
    ['.card {\n  color: red;\n}', 'css'],
    ['name: nook\nversion: 1\nitems:\n  - a', 'yaml'],
    ["import React from 'react';\nexport default App;", 'javascript'],
  ])('detects %j as %s', (code, language) => {
    expect(detectLanguage(code)).toBe(language);
  });

  it.each(['', '   ', 'hello', 'Remember to call back'])(
    'returns null for %j rather than guessing',
    (code) => {
      expect(detectLanguage(code)).toBeNull();
    },
  );

  it('does not read a Python comment as a Markdown heading', () => {
    expect(detectLanguage('# add one\ndef inc(x):\n    return x + 1')).toBe(
      'python',
    );
  });

  it('keeps CSS declarations out of YAML', () => {
    expect(detectLanguage('color: red;\nmargin: 0;')).not.toBe('yaml');
  });
});
