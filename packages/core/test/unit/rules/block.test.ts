import { describe, it, expect } from 'vitest';
import { convert } from '../../../src/core/converter.js';

describe('block rules', () => {
    describe('headings', () => {
        it('converts h1-h6 to atx style', () => {
            expect(convert('<h1>Title</h1>').markdown).toBe('# Title\n');
            expect(convert('<h2>Sub</h2>').markdown).toBe('## Sub\n');
            expect(convert('<h3>H3</h3>').markdown).toBe('### H3\n');
            expect(convert('<h4>H4</h4>').markdown).toBe('#### H4\n');
            expect(convert('<h5>H5</h5>').markdown).toBe('##### H5\n');
            expect(convert('<h6>H6</h6>').markdown).toBe('###### H6\n');
        });

        it('supports setext style for h1/h2', () => {
            const h1 = convert('<h1>Title</h1>', { headingStyle: 'setext' });
            expect(h1.markdown).toBe('Title\n=====\n');

            const h2 = convert('<h2>Sub</h2>', { headingStyle: 'setext' });
            expect(h2.markdown).toBe('Sub\n---\n');

            // h3+ still uses atx
            const h3 = convert('<h3>H3</h3>', { headingStyle: 'setext' });
            expect(h3.markdown).toBe('### H3\n');
        });

        it('skips empty headings', () => {
            expect(convert('<h1></h1>').markdown).toBe('\n');
        });

        it('collapses line breaks and whitespace inside headings', () => {
            expect(convert('<h2>Test behavior.<br>Before release.</h2>').markdown).toBe('## Test behavior. Before release.\n');
            expect(convert('<h1>\n  Multi\n  line\n</h1>').markdown).toBe('# Multi line\n');
            expect(convert('<h1>A<br>B</h1>', { headingStyle: 'setext' }).markdown).toBe('A B\n===\n');
        });
    });

    describe('paragraphs', () => {
        it('converts paragraphs', () => {
            expect(convert('<p>Hello</p>').markdown).toBe('Hello\n');
        });

        it('separates multiple paragraphs', () => {
            expect(convert('<p>One</p><p>Two</p>').markdown).toBe('One\n\nTwo\n');
        });
    });

    describe('generic block containers', () => {
        it.each([
            'div',
            'section',
            'article',
            'main',
            'header',
            'footer',
            'aside',
            'nav',
            'figure',
            'figcaption',
            'details',
            'summary',
            'dl',
            'dt',
            'dd',
            'address',
            'fieldset',
            'legend',
            'form',
            'hgroup',
            'search'
        ])('separates sibling <%s> elements into paragraphs', tag => {
            expect(convert(`<${tag}>One</${tag}><${tag}>Two</${tag}>`).markdown).toBe('One\n\nTwo\n');
        });

        it('separates a block from inline content before it', () => {
            expect(convert('<span>Price</span><div>In stock</div>').markdown).toBe('Price\n\nIn stock\n');
        });

        it('keeps blocks inside a table cell on one line', () => {
            const { markdown } = convert('<table><thead><tr><th><div>One</div><div>Two</div></th></tr></thead></table>');
            expect(markdown).toContain('| One Two |');
        });

        it('keeps a link that wraps blocks on one line', () => {
            expect(convert('<a href="/post"><div>Title</div><div>Summary</div></a>').markdown).toBe('[Title Summary](/post)\n');
        });

        it('renders blocks inside a list item as indented paragraphs', () => {
            expect(convert('<ul><li><div>One</div><div>Two</div></li></ul>').markdown).toBe('- One\n\n  Two\n');
        });

        it('keeps the indentation of a nested list wrapped in a block', () => {
            expect(convert('<ul><li>P<div><ul><li>a</li><li>b</li></ul></div></li></ul>').markdown).toBe('- P\n\n    - a\n    - b\n');
        });
    });

    describe('blockquotes', () => {
        it('converts blockquotes', () => {
            const { markdown } = convert('<blockquote><p>Quote</p></blockquote>');
            expect(markdown).toContain('> Quote');
        });
    });

    describe('code blocks', () => {
        it.each([
            [
                'converts pre/code to fenced code blocks',
                '<pre><code class="language-js">const x = 1;</code></pre>',
                '```js\nconst x = 1;\n```'
            ],
            ['handles pre without language', '<pre><code>plain code</code></pre>', '```\nplain code\n```'],
            [
                'detects language from pre class with language- prefix',
                '<pre class="language-js"><code>const x = 1;</code></pre>',
                '```js\nconst x = 1;\n```'
            ],
            ['detects mermaid from bare pre class', '<pre class="mermaid">graph TD\n  A-->B</pre>', '```mermaid\ngraph TD\n  A-->B\n```'],
            [
                'detects language-mermaid from pre class',
                '<pre class="language-mermaid">graph TD\n  A-->B</pre>',
                '```mermaid\ngraph TD\n  A-->B\n```'
            ],
            [
                'prefers code child language over pre class',
                '<pre class="language-text"><code class="language-js">const x = 1;</code></pre>',
                '```js\nconst x = 1;\n```'
            ],
            ['ignores non-language bare classes on pre', '<pre class="highlight">plain code</pre>', '```\nplain code\n```']
        ])('%s', (_name, html, expected) => {
            expect(convert(html).markdown).toContain(expected);
        });
    });

    describe('horizontal rules', () => {
        it('converts <hr> to ---', () => {
            expect(convert('<hr>').markdown).toContain('---');
        });
    });

    describe('line breaks', () => {
        it('converts <br> to markdown line break', () => {
            expect(convert('<p>line1<br>line2</p>').markdown).toContain('line1  \nline2');
        });
    });

    describe('code blocks with tilde fence', () => {
        it('uses tilde fence when fenceChar is ~', () => {
            const { markdown } = convert('<pre><code class="language-py">x = 1</code></pre>', { fenceChar: '~' });
            expect(markdown).toContain('~~~py\nx = 1\n~~~');
        });
    });

    describe('empty elements', () => {
        it('empty <p> produces no output', () => {
            expect(convert('<p></p>').markdown).toBe('\n');
        });

        it('whitespace-only <p> produces no output', () => {
            expect(convert('<p>   </p>').markdown).toBe('\n');
        });
    });

    describe('code block fence length', () => {
        it('uses a fence longer than any backtick run in the content', () => {
            const html = '<pre><code class="language-md">```js\nconst x = 1;\n```</code></pre><h2>Next section</h2>';
            const { markdown } = convert(html);
            expect(markdown).toContain('````md\n```js\nconst x = 1;\n```\n````');
            expect(markdown).toContain('## Next section');
        });

        it('uses a tilde fence longer than any tilde run in the content', () => {
            const { markdown } = convert('<pre><code>~~~~\nx\n~~~~</code></pre>', { fenceChar: '~' });
            expect(markdown).toContain('~~~~~\n~~~~\nx\n~~~~\n~~~~~');
        });

        it('keeps a three-character fence for content with no long runs', () => {
            const { markdown } = convert('<pre><code>a `b` c</code></pre>');
            expect(markdown).toContain('```\na `b` c\n```');
            expect(markdown).not.toContain('````');
        });
    });

    describe('multi-line blockquotes', () => {
        it('prefixes each line with >', () => {
            const { markdown } = convert('<blockquote><p>Line one</p><p>Line two</p></blockquote>');
            expect(markdown).toContain('> Line one');
            expect(markdown).toContain('> Line two');
        });
    });

    describe('stripped tags', () => {
        it('strips <noscript>', () => {
            const { markdown } = convert('<p>Keep</p><noscript>No JS</noscript>');
            expect(markdown).toContain('Keep');
            expect(markdown).not.toContain('No JS');
        });

        it('strips <template>', () => {
            const { markdown } = convert('<p>Keep</p><template>Template</template>');
            expect(markdown).toContain('Keep');
            expect(markdown).not.toContain('Template');
        });
    });

    describe('metadata stripping', () => {
        it('strips <head> and its contents from body markdown', () => {
            const { markdown } = convert(
                "<html><head><title>Page Title</title><meta name='desc' content='test'></head><body><p>Content</p></body></html>",
                { frontmatter: false }
            );
            expect(markdown).not.toContain('Page Title');
            expect(markdown).toContain('Content');
        });

        it('strips standalone <title>', () => {
            const { markdown } = convert('<title>My Title</title><p>Body</p>');
            expect(markdown).not.toContain('My Title');
            expect(markdown).toContain('Body');
        });

        it('strips <meta> and <link> tags', () => {
            const { markdown } = convert('<meta charset="utf-8"><link rel="stylesheet" href="style.css"><p>Content</p>');
            expect(markdown).toContain('Content');
            expect(markdown).not.toContain('stylesheet');
        });
    });
});
