// Case study pages only (work/[slug].astro). Each [data-reveal] (a CaseSection or a gallery
// figure) fades in and rises 40px once, when it enters the viewport. Its [data-reveal-head]
// elements go first; then each child of [data-reveal-body], 80ms apart (global.css).
//
// Progressive enhancement: the hidden state exists only under html.reveal-ready, which this
// script adds after marking what is already on screen as revealed, so without JS, with
// reduced motion or without IntersectionObserver nothing is ever hidden.
export const READY_CLASS = "reveal-ready";
const REVEALED = "data-revealed";
const INSTANT = "data-reveal-instant";

const prefersReducedMotion = (win) =>
  win.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

const inViewport = (el, win) => {
  const rect = el.getBoundingClientRect();
  return rect.top < win.innerHeight && rect.bottom > 0;
};

// Heading parts share step 0; body children take steps 1, 2, 3… A figure is its own item.
const markItems = (target) => {
  const head = [...target.querySelectorAll("[data-reveal-head]")];
  const body = target.querySelector("[data-reveal-body]");
  const items = head.length || body ? head : [target];
  items.forEach((el) => {
    el.setAttribute("data-reveal-item", "");
    el.style.setProperty("--reveal-step", "0");
  });
  [...(body?.children ?? [])].forEach((el, index) => {
    el.setAttribute("data-reveal-item", "");
    el.style.setProperty("--reveal-step", String(index + 1));
  });
};

/** Sets up the reveal. Returns a cleanup function. */
export function initCaseReveal(doc = document, win = window) {
  const targets = [...doc.querySelectorAll("[data-reveal]")];
  if (
    !targets.length ||
    typeof win.IntersectionObserver !== "function" ||
    prefersReducedMotion(win)
  ) {
    return () => {};
  }

  const reveal = (target, { instant = false } = {}) => {
    if (target.hasAttribute(REVEALED)) return;
    if (instant) target.setAttribute(INSTANT, "");
    target.setAttribute(REVEALED, "");
    observer.unobserve(target);
  };

  const observer = new win.IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) reveal(entry.target);
      });
    },
    { rootMargin: "0px 0px -10% 0px" },
  );

  targets.forEach((target) => {
    markItems(target);
    // Already on screen when the page loads: shown as is, never animated.
    if (inViewport(target, win)) target.setAttribute(REVEALED, "");
    else observer.observe(target);
  });
  doc.documentElement.classList.add(READY_CLASS);

  // Keyboard focus never lands on hidden content: its section appears at once.
  const onFocusIn = (event) => {
    const target = event.target.closest?.(`[data-reveal]:not([${REVEALED}])`);
    if (target) reveal(target, { instant: true });
  };
  doc.addEventListener("focusin", onFocusIn);

  return () => {
    observer.disconnect();
    doc.removeEventListener("focusin", onFocusIn);
    doc.documentElement.classList.remove(READY_CLASS);
  };
}
