/**
 * The arrow a text link carries, from its href: "↓" for an anchor on the same page, "↗" for
 * an external site, "→" for another page, and "←" when `back` returns to a list.
 * Header, menu overlay and social links are fixed navigation and carry no arrow.
 */
export function linkArrow(href, { back = false } = {}) {
  if (back) return "←";
  if (href.startsWith("#")) return "↓";
  if (isExternal(href)) return "↗";
  return "→";
}

const DIRECTIONS = { "→": "right", "↗": "out", "↓": "down", "←": "left" };

/** The way an arrow nudges on hover and focus (see LinkArrow.astro): one name per glyph. */
export function arrowDirection(arrow) {
  return DIRECTIONS[arrow];
}

/** True for links that leave the site (another origin or mailto:). */
export function isExternal(href) {
  return opensInNewTab(href) || href.startsWith("mailto:");
}

/** Links to another origin open in a new tab; mailto: hands off to the mail app instead. */
export function opensInNewTab(href) {
  return /^(https?:)?\/\//.test(href);
}
