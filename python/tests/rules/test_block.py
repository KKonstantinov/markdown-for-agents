import pytest

from markdown_for_agents import convert


class TestHeadings:
    def test_converts_h1_to_h6_atx_style(self):
        assert convert("<h1>Title</h1>").markdown == "# Title\n"
        assert convert("<h2>Sub</h2>").markdown == "## Sub\n"
        assert convert("<h3>H3</h3>").markdown == "### H3\n"
        assert convert("<h4>H4</h4>").markdown == "#### H4\n"
        assert convert("<h5>H5</h5>").markdown == "##### H5\n"
        assert convert("<h6>H6</h6>").markdown == "###### H6\n"

    def test_supports_setext_style(self):
        h1 = convert("<h1>Title</h1>", heading_style="setext")
        assert h1.markdown == "Title\n=====\n"

        h2 = convert("<h2>Sub</h2>", heading_style="setext")
        assert h2.markdown == "Sub\n---\n"

        # h3+ still uses atx
        h3 = convert("<h3>H3</h3>", heading_style="setext")
        assert h3.markdown == "### H3\n"

    def test_skips_empty_headings(self):
        assert convert("<h1></h1>").markdown == "\n"

    def test_collapses_line_breaks_and_whitespace_inside_headings(self):
        assert convert("<h2>Test behavior.<br>Before release.</h2>").markdown == "## Test behavior. Before release.\n"
        assert convert("<h1>\n  Multi\n  line\n</h1>").markdown == "# Multi line\n"
        assert convert("<h1>A<br>B</h1>", heading_style="setext").markdown == "A B\n===\n"


class TestParagraphs:
    def test_converts_paragraphs(self):
        assert convert("<p>Hello</p>").markdown == "Hello\n"

    def test_separates_multiple_paragraphs(self):
        assert convert("<p>One</p><p>Two</p>").markdown == "One\n\nTwo\n"


class TestGenericBlockContainers:
    @pytest.mark.parametrize(
        "tag",
        [
            "div",
            "section",
            "article",
            "main",
            "header",
            "footer",
            "aside",
            "nav",
            "figure",
            "figcaption",
            "details",
            "summary",
            "dl",
            "dt",
            "dd",
            "address",
            "fieldset",
            "legend",
            "form",
            "hgroup",
            "search",
        ],
    )
    def test_separates_sibling_blocks_into_paragraphs(self, tag):
        assert convert(f"<{tag}>One</{tag}><{tag}>Two</{tag}>").markdown == "One\n\nTwo\n"

    def test_separates_a_block_from_inline_content_before_it(self):
        assert convert("<span>Price</span><div>In stock</div>").markdown == "Price\n\nIn stock\n"

    def test_keeps_blocks_inside_a_table_cell_on_one_line(self):
        result = convert("<table><thead><tr><th><div>One</div><div>Two</div></th></tr></thead></table>")
        assert "| One Two |" in result.markdown

    def test_keeps_a_link_that_wraps_blocks_on_one_line(self):
        assert convert('<a href="/post"><div>Title</div><div>Summary</div></a>').markdown == "[Title Summary](/post)\n"

    def test_renders_blocks_inside_a_list_item_as_indented_paragraphs(self):
        assert convert("<ul><li><div>One</div><div>Two</div></li></ul>").markdown == "- One\n\n  Two\n"

    def test_keeps_the_indentation_of_a_nested_list_wrapped_in_a_block(self):
        html = "<ul><li>P<div><ul><li>a</li><li>b</li></ul></div></li></ul>"
        assert convert(html).markdown == "- P\n\n    - a\n    - b\n"


class TestBlockquotes:
    def test_converts_blockquotes(self):
        result = convert("<blockquote><p>Quote</p></blockquote>")
        assert "> Quote" in result.markdown


class TestCodeBlocks:
    @pytest.mark.parametrize(
        "html, expected",
        [
            ('<pre><code class="language-js">const x = 1;</code></pre>', "```js\nconst x = 1;\n```"),
            ("<pre><code>plain code</code></pre>", "```\nplain code\n```"),
            ('<pre class="language-js"><code>const x = 1;</code></pre>', "```js\nconst x = 1;\n```"),
            ('<pre class="mermaid">graph TD\n  A-->B</pre>', "```mermaid\ngraph TD\n  A-->B\n```"),
            ('<pre class="language-mermaid">graph TD\n  A-->B</pre>', "```mermaid\ngraph TD\n  A-->B\n```"),
            (
                '<pre class="language-text"><code class="language-js">const x = 1;</code></pre>',
                "```js\nconst x = 1;\n```",
            ),
            ('<pre class="highlight">plain code</pre>', "```\nplain code\n```"),
        ],
    )
    def test_code_block_variations(self, html, expected):
        assert expected in convert(html).markdown


class TestHorizontalRules:
    def test_converts_hr_to_dashes(self):
        assert "---" in convert("<hr>").markdown


class TestLineBreaks:
    def test_converts_br_to_markdown_line_break(self):
        assert "line1  \nline2" in convert("<p>line1<br>line2</p>").markdown


class TestTildeFence:
    def test_uses_tilde_fence(self):
        result = convert('<pre><code class="language-py">x = 1</code></pre>', fence_char="~")
        assert "~~~py\nx = 1\n~~~" in result.markdown


class TestFenceLength:
    def test_fence_longer_than_backtick_run(self):
        html = '<pre><code class="language-md">```js\nconst x = 1;\n```</code></pre><h2>Next section</h2>'
        result = convert(html)
        assert "````md\n```js\nconst x = 1;\n```\n````" in result.markdown
        assert "## Next section" in result.markdown

    def test_tilde_fence_longer_than_tilde_run(self):
        result = convert("<pre><code>~~~~\nx\n~~~~</code></pre>", fence_char="~")
        assert "~~~~~\n~~~~\nx\n~~~~\n~~~~~" in result.markdown

    def test_three_char_fence_without_long_runs(self):
        assert "```\na `b` c\n```" in convert("<pre><code>a `b` c</code></pre>").markdown


class TestEmptyElements:
    def test_empty_p_produces_no_output(self):
        assert convert("<p></p>").markdown == "\n"

    def test_whitespace_only_p_produces_no_output(self):
        assert convert("<p>   </p>").markdown == "\n"


class TestMultiLineBlockquotes:
    def test_prefixes_each_line(self):
        result = convert("<blockquote><p>Line one</p><p>Line two</p></blockquote>")
        assert "> Line one" in result.markdown
        assert "> Line two" in result.markdown


class TestStrippedTags:
    def test_strips_noscript(self):
        result = convert("<p>Keep</p><noscript>No JS</noscript>")
        assert "Keep" in result.markdown
        assert "No JS" not in result.markdown

    def test_strips_template(self):
        result = convert("<p>Keep</p><template>Template</template>")
        assert "Keep" in result.markdown
        assert "Template" not in result.markdown


class TestMetadataStripping:
    def test_strips_head_and_contents(self):
        html = (
            "<html><head><title>Page Title</title>"
            "<meta name='desc' content='test'></head>"
            "<body><p>Content</p></body></html>"
        )
        result = convert(html, frontmatter=False)
        assert "Page Title" not in result.markdown
        assert "Content" in result.markdown

    def test_strips_standalone_title(self):
        result = convert("<title>My Title</title><p>Body</p>")
        assert "My Title" not in result.markdown
        assert "Body" in result.markdown

    def test_strips_meta_and_link_tags(self):
        result = convert('<meta charset="utf-8"><link rel="stylesheet" href="style.css"><p>Content</p>')
        assert "Content" in result.markdown
        assert "stylesheet" not in result.markdown
