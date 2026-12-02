import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { initCaseReveal, READY_CLASS } from "./case-reveal.js";

let observers;
let cleanup;

class FakeObserver {
  constructor(callback, options) {
    this.callback = callback;
    this.options = options;
    this.observed = new Set();
    observers.push(this);
  }
  observe(el) {
    this.observed.add(el);
  }
  unobserve(el) {
    this.observed.delete(el);
  }
  disconnect() {
    this.observed.clear();
  }
  // Simulates `el` scrolling into view.
  enter(el) {
    this.callback([{ target: el, isIntersecting: true }], this);
  }
}

// Positions each target: `top` in px from the top of a 800px viewport.
const place = (el, top) => {
  el.getBoundingClientRect = () => ({ top, bottom: top + 400 });
};

const setReducedMotion = (reduce) => {
  window.matchMedia = (query) => ({
    matches: reduce && query === "(prefers-reduced-motion: reduce)",
  });
};

const section = (id) => document.getElementById(id);
const observer = () => observers[0];
const ready = () => document.documentElement.classList.contains(READY_CLASS);

beforeEach(() => {
  observers = [];
  window.IntersectionObserver = FakeObserver;
  window.innerHeight = 800;
  setReducedMotion(false);
  document.body.innerHTML = `
    <section id="first" data-reveal>
      <p data-reveal-head>01 —</p>
      <h2 data-reveal-head>The problem</h2>
      <div data-reveal-body><p>One</p></div>
    </section>
    <section id="second" data-reveal>
      <p data-reveal-head>02 —</p>
      <h2 data-reveal-head>Process</h2>
      <div data-reveal-body>
        <p>One</p>
        <ol><li><a id="link" href="#">Two</a></li></ol>
        <p>Three</p>
      </div>
    </section>
    <figure id="board" data-reveal><img alt="" /></figure>`;
  place(section("first"), 100);
  place(section("second"), 1200);
  place(section("board"), 2000);
});

afterEach(() => {
  cleanup?.();
  cleanup = undefined;
  delete window.IntersectionObserver;
  delete window.matchMedia;
});

describe("case reveal", () => {
  it("shows what is already on screen without animating it", () => {
    cleanup = initCaseReveal();
    expect(section("first").hasAttribute("data-revealed")).toBe(true);
    expect(observer().observed.has(section("first"))).toBe(false);
    expect(observer().observed.has(section("second"))).toBe(true);
    expect(observer().observed.has(section("board"))).toBe(true);
    expect(ready()).toBe(true);
  });

  it("orders the heading first, then each body child 80ms apart", () => {
    cleanup = initCaseReveal();
    const steps = [
      ...section("second").querySelectorAll("[data-reveal-item]"),
    ].map(
      (el) => `${el.tagName}:${el.style.getPropertyValue("--reveal-step")}`,
    );
    expect(steps).toEqual(["P:0", "H2:0", "P:1", "OL:2", "P:3"]);
  });

  it("treats a gallery figure as a single item", () => {
    cleanup = initCaseReveal();
    expect(section("board").hasAttribute("data-reveal-item")).toBe(true);
    expect(section("board").querySelector("[data-reveal-item]")).toBeNull();
  });

  it("reveals a section once when it enters the viewport", () => {
    cleanup = initCaseReveal();
    observer().enter(section("second"));
    expect(section("second").hasAttribute("data-revealed")).toBe(true);
    expect(section("second").hasAttribute("data-reveal-instant")).toBe(false);
    expect(observer().observed.has(section("second"))).toBe(false);
  });

  it("reveals a hidden section at once when keyboard focus enters it", () => {
    cleanup = initCaseReveal();
    document.getElementById("link").focus();
    expect(section("second").hasAttribute("data-revealed")).toBe(true);
    expect(section("second").hasAttribute("data-reveal-instant")).toBe(true);
    expect(observer().observed.has(section("second"))).toBe(false);
  });

  it("hides nothing with reduced motion", () => {
    setReducedMotion(true);
    cleanup = initCaseReveal();
    expect(observers).toHaveLength(0);
    expect(ready()).toBe(false);
  });

  it("hides nothing without IntersectionObserver", () => {
    delete window.IntersectionObserver;
    cleanup = initCaseReveal();
    expect(ready()).toBe(false);
  });

  it("cleans up: stops observing and shows everything", () => {
    cleanup = initCaseReveal();
    cleanup();
    cleanup = undefined;
    expect(observer().observed.size).toBe(0);
    expect(ready()).toBe(false);
  });
});
