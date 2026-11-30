---
'markdown-for-agents': patch
---

Fix three conversion bugs, in both the TypeScript core and the Python package.

- Block elements with no Markdown syntax of their own (`<div>`, `<section>`, `<article>`, `<figure>`, `<dl>` and similar) now start their own block. Sibling blocks used to run together on one line, so `<div>A</div><div>B</div>` became `A B`. Inside links and table cells the text
  stays on one line, so card links and GFM tables do not break.
- An element that renders nothing, such as an empty `<span>`, no longer removes the space between its neighbours. `<a href="#">Skip</a><span></span><span>All</span>` used to become `[Skip](#)All`.
- Content extraction keeps a `<header>` inside `<article>`, `<main>` or `<section>`, where it usually holds the article title, and still strips the page-level header. The title used to be dropped from most blog and news pages.
