/**
 * Helpers for the capture data in projects.js: `src` maps each width to its file
 * ({ src } from an asset import); `width`/`height` are the largest version's size.
 */

/** `srcset` for a capture: "file-320.webp 320w, file-480.webp 480w". */
export function srcsetFor(capture) {
  return Object.keys(capture.src)
    .map((width) => `${capture.src[width].src} ${width}w`)
    .join(", ");
}

/** The largest version's file URL. */
export function largestSrc(capture) {
  return capture.src[capture.width].src;
}

/**
 * How far a capture shown at full width in a clipping box moves to show its bottom edge,
 * as a % of its own height (negative: it moves up). `boxWidth` and `boxHeight` share a unit.
 * A capture shorter than its box doesn't move.
 */
export function captureShift(capture, boxWidth, boxHeight) {
  const height = boxWidth * (capture.height / capture.width);
  const hidden = Math.max(1 - boxHeight / height, 0);
  return hidden === 0 ? 0 : -hidden * 100;
}

// Hover scroll pace: a constant average speed, so a tall capture takes longer, within limits.
const HOVER_SPEED = 250; // px per second, at the rendered size
const HOVER_MIN = 4; // seconds
const HOVER_MAX = 20;

/** Seconds the hover scroll takes to cover `distance` rendered px. */
export function hoverDuration(distance) {
  return Math.min(Math.max(distance / HOVER_SPEED, HOVER_MIN), HOVER_MAX);
}

/**
 * Sets `--capture-duration` on each hover-scrolled capture from its rendered size, and again
 * whenever that size changes. Without JS the CSS falls back to the 4s minimum.
 *
 * It also keeps the way back at its full 700ms. Browsers shorten a transition that returns
 * to the exact value it left, so leaving early would snap the capture to the top. Each time
 * the scroll starts, the resting value moves by an invisible 0.01px, so it never matches.
 */
export function initCaptureHover(doc = document, win = window) {
  if (typeof win.ResizeObserver !== "function") return;
  const observer = new win.ResizeObserver((entries) => {
    entries.forEach(({ target }) => {
      const distance = target.offsetHeight - target.parentElement.clientHeight;
      target.style.setProperty(
        "--capture-duration",
        `${hoverDuration(distance).toFixed(2)}s`,
      );
    });
  });
  doc.querySelectorAll("[data-capture-hover]").forEach((capture) => {
    observer.observe(capture);
    const swapRest = () => {
      const moved = capture.style.getPropertyValue("--capture-rest");
      capture.style.setProperty(
        "--capture-rest",
        moved === "0.01px" ? "0px" : "0.01px",
      );
    };
    const card = capture.closest(".group");
    card?.addEventListener("pointerenter", swapRest);
    card?.addEventListener("focusin", swapRest);
  });
}
