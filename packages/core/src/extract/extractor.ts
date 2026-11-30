import type { Document, Element, ChildNode } from 'domhandler';
import { isTag } from 'domhandler';
import type { ExtractOptions } from '../types.js';
import { DEFAULT_STRIP_TAGS, DEFAULT_STRIP_ROLES, DEFAULT_STRIP_CLASSES, DEFAULT_STRIP_IDS } from './selectors.js';

/**
 * Elements that scope a `<header>` to themselves. Following HTML-AAM, a header
 * inside one of these belongs to that section (it often holds the article
 * title) and is not the site-wide banner, so extraction keeps it.
 */
const SECTIONING_ELEMENTS = new Set(['article', 'aside', 'main', 'nav', 'section']);

/**
 * Remove non-content elements from a parsed HTML document in-place.
 *
 * Strips elements matching the built-in selectors (nav, ads, sidebars, etc.)
 * plus any additional patterns provided via {@link ExtractOptions}.
 *
 * @param document - The parsed DOM tree to prune.
 * @param options - Additional selectors and overrides.
 */
export function extractContent(document: Document, options?: ExtractOptions): void {
    const stripTags = new Set([...DEFAULT_STRIP_TAGS, ...(options?.stripTags ?? [])]);

    if (options?.keepHeader) stripTags.delete('header');
    if (options?.keepFooter) stripTags.delete('footer');
    if (options?.keepNav) stripTags.delete('nav');

    const stripRoles = new Set([...DEFAULT_STRIP_ROLES, ...(options?.stripRoles ?? [])]);

    const stripClasses = [...DEFAULT_STRIP_CLASSES, ...(options?.stripClasses ?? [])];

    const stripIds = [...DEFAULT_STRIP_IDS, ...(options?.stripIds ?? [])];

    const stripHidden = !options?.keepHidden;

    pruneTree(document, stripTags, stripRoles, stripClasses, stripIds, stripHidden);
}

/**
 * Recursively walks the DOM tree and removes elements that match any
 * of the strip criteria. Removal is done in-place by splicing the
 * parent's `children` array.
 *
 * @param node - The parent node whose children will be inspected.
 * @param stripTags - Tag names to remove (e.g. `nav`, `footer`).
 * @param stripRoles - ARIA roles to remove (e.g. `navigation`, `banner`).
 * @param stripClasses - CSS class substrings or regex patterns to match for removal.
 * @param stripIds - Element ID substrings or regex patterns to match for removal.
 * @param stripHidden - Whether to remove elements hidden from rendering or from the accessibility tree.
 * @param insideSection - Whether `node` is inside a sectioning element (see {@link SECTIONING_ELEMENTS}).
 */
function pruneTree(
    node: Document | Element,
    stripTags: Set<string>,
    stripRoles: Set<string>,
    stripClasses: (string | RegExp)[],
    stripIds: (string | RegExp)[],
    stripHidden: boolean,
    insideSection = false
): void {
    const toRemove: ChildNode[] = [];

    for (const child of node.children) {
        if (!isTag(child)) continue;

        const el = child;

        if (shouldStrip(el, stripTags, stripRoles, stripClasses, stripIds, stripHidden, insideSection)) {
            toRemove.push(child);
            continue;
        }

        pruneTree(el, stripTags, stripRoles, stripClasses, stripIds, stripHidden, insideSection || SECTIONING_ELEMENTS.has(el.name));
    }

    for (const child of toRemove) {
        const idx = node.children.indexOf(child);
        if (idx !== -1) {
            node.children.splice(idx, 1);
            child.parent = null;
        }
    }
}

/**
 * Determines whether an element should be stripped from the DOM tree.
 *
 * Checks against tag name, hidden state, ARIA role, CSS class, and element ID in that order.
 *
 * @param el - The element to evaluate.
 * @param stripTags - Tag names to match.
 * @param stripRoles - ARIA roles to match.
 * @param stripClasses - CSS class substrings or regex patterns to match.
 * @param stripIds - Element ID substrings or regex patterns to match.
 * @param stripHidden - Whether hidden elements match.
 * @param insideSection - Whether `el` is inside a sectioning element, where a `<header>` is kept.
 * @returns `true` if the element matches any strip criterion.
 */
function shouldStrip(
    el: Element,
    stripTags: Set<string>,
    stripRoles: Set<string>,
    stripClasses: (string | RegExp)[],
    stripIds: (string | RegExp)[],
    stripHidden: boolean,
    insideSection: boolean
): boolean {
    const sectionHeader = el.name === 'header' && insideSection;
    if (stripTags.has(el.name) && !sectionHeader) return true;

    if (stripHidden && isHidden(el)) return true;

    const role = el.attribs.role;
    if (role && stripRoles.has(role)) return true;

    const className = el.attribs.class;
    if (className && matchesAny(stripBrackets(className), stripClasses)) return true;

    const id = el.attribs.id;
    if (id && matchesAny(id, stripIds)) return true;

    return false;
}

/**
 * Whether an element is hidden from rendering (the `hidden` attribute, with any
 * value including `until-found`) or from the accessibility tree
 * (`aria-hidden="true"`). Such content is decorative, collapsed, or a layout
 * duplicate of visible text, and never what an agent should read.
 */
function isHidden(el: Element): boolean {
    if ('hidden' in el.attribs) return true;
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition -- attribute may be undefined at runtime
    return el.attribs['aria-hidden']?.toLowerCase() === 'true';
}

/**
 * Remove Tailwind CSS arbitrary-value brackets from a class string so that
 * CSS custom property names (e.g. `[--fd-sidebar-width:268px]`) don't
 * trigger semantic class-name patterns like `/sidebar/`.
 */
function stripBrackets(value: string): string {
    let result = '';
    let depth = 0;
    for (const element of value) {
        if (element === '[') depth++;
        else if (element === ']') depth--;
        else if (depth === 0) result += element;
    }
    return result;
}

/**
 * Tests a string against a list of patterns.
 *
 * @param value - The string to test (e.g. a class name or element ID).
 * @param patterns - String substrings (checked with `includes`) or `RegExp` instances.
 * @returns `true` if `value` matches at least one pattern.
 */
function matchesAny(value: string, patterns: (string | RegExp)[]): boolean {
    for (const pattern of patterns) {
        if ((typeof pattern === 'string' && value.includes(pattern)) || (pattern instanceof RegExp && pattern.test(value))) return true;
    }
    return false;
}
