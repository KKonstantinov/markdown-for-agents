from __future__ import annotations

from ..dom.nodes import Element, Text


def get_text_content(node: Element | Text) -> str:
    """Recursively extract plain text content from a DOM node."""
    if isinstance(node, Text):
        return node.data
    if hasattr(node, "children"):
        return "".join(get_text_content(child) for child in node.children)
    return ""


def longest_run(text: str, char: str) -> int:
    """Return the length of the longest run of ``char`` in ``text``.

    Used to size code fences and inline code delimiters so that runs of the
    same character inside the content cannot close them early.
    """
    longest = current = 0
    for c in text:
        current = current + 1 if c == char else 0
        longest = max(longest, current)
    return longest


def join_lines(text: str) -> str:
    """Join multi-line text onto one line.

    Each line break, together with the whitespace and blank lines around it,
    becomes a single space. Whitespace inside a line is kept. Used where
    Markdown allows only one line, such as link text and table cells.
    Splitting keeps this linear; a regex like ``\\s*\\n\\s*`` backtracks
    quadratically on long runs of spaces.
    """
    return " ".join(stripped for line in text.split("\n") if (stripped := line.strip()))
