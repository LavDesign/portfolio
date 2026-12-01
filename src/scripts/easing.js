/**
 * Reads an easing token from global.css (@theme), such as "--ease-brand", so Web Animations
 * use the same curves as CSS without repeating their values. Read when an animation starts.
 * Without the token (no stylesheet) it returns undefined and the browser's default applies.
 */
export function cssEasing(token, root = document.documentElement) {
  return getComputedStyle(root).getPropertyValue(token).trim() || undefined;
}
