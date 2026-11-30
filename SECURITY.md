# Security Policy

## Supported Versions

Security fixes are released for the latest minor version of each package:

| Package                                                                               | Supported |
| ------------------------------------------------------------------------------------- | --------- |
| `markdown-for-agents` (npm, JSR, PyPI)                                                | 1.x       |
| `@markdown-for-agents/audit`                                                          | 1.x       |
| `@markdown-for-agents/*` middleware (Express, Fastify, Hono, Next.js, SvelteKit, Web) | 1.x       |

Older majors do not receive fixes. Upgrade to the latest release before reporting.

## Reporting a Vulnerability

Please do not open a public issue for security problems.

Report it privately through GitHub instead: [open a security advisory](https://github.com/KKonstantinov/markdown-for-agents/security/advisories/new). Include the affected package and version, the input that triggers the problem (HTML, URL or request), and what happens.

You should get a reply within 7 days. Once the issue is confirmed, a fix is released and the advisory is published with credit to you, unless you prefer to stay anonymous.

## Scope

`markdown-for-agents` is built to convert untrusted HTML, so these are in scope:

- Crafted HTML that makes conversion hang, use excessive memory, or crash (for example catastrophic regex backtracking or unbounded recursion)
- Content the converter always strips (`<script>`, `<style>`, `<noscript>`, `<template>`) leaking into the output
- Middleware behavior that leaks content or poisons caches (for example a Markdown response cached and served to a client that asked for HTML)

Out of scope:

- Link and image URLs are passed through as written, including `javascript:` and `data:` URLs. Sanitize the Markdown before rendering it to HTML if it comes from untrusted pages.
- Bugs in your own rules or custom tokenizers passed in through options.
