import { describe, expect, it } from "vitest";

import {
  captureShift,
  hoverDuration,
  initCaptureHover,
  largestSrc,
  srcsetFor,
} from "./captures.js";

const capture = {
  src: { 960: { src: "/a-960.webp" }, 1440: { src: "/a-1440.webp" } },
  width: 1440,
  height: 4443,
  alt: "A capture",
};

describe("srcsetFor", () => {
  it("lists every width with its file", () => {
    expect(srcsetFor(capture)).toBe("/a-960.webp 960w, /a-1440.webp 1440w");
  });
});

describe("largestSrc", () => {
  it("returns the file at the capture's own width", () => {
    expect(largestSrc(capture)).toBe("/a-1440.webp");
  });
});

describe("captureShift", () => {
  it("moves a tall capture until its bottom meets the box's", () => {
    // Full width in a 16:10 frame: the box shows 0.625 of a width; the capture is 3.085 tall.
    expect(captureShift(capture, 1, 10 / 16)).toBeCloseTo(-79.743, 3);
  });

  it("keeps a capture shorter than its box still", () => {
    expect(captureShift({ width: 16, height: 9 }, 1, 10 / 16)).toBe(0);
  });
});

describe("hoverDuration", () => {
  it("covers the distance at 250px per second", () => {
    expect(hoverDuration(2500)).toBe(10);
  });

  it("stays between 4 and 20 seconds", () => {
    expect(hoverDuration(-50)).toBe(4);
    expect(hoverDuration(300)).toBe(4);
    expect(hoverDuration(9000)).toBe(20);
  });
});

describe("initCaptureHover", () => {
  it("sets each capture's duration from its rendered size", () => {
    document.body.innerHTML = "<div><img data-capture-hover /></div>";
    const image = document.querySelector("img");
    Object.defineProperty(image, "offsetHeight", { value: 2800 });
    Object.defineProperty(image.parentElement, "clientHeight", { value: 300 });
    let resize;
    const ResizeObserver = class {
      constructor(callback) {
        resize = callback;
      }
      observe(target) {
        resize([{ target }]);
      }
    };

    initCaptureHover(document, { ResizeObserver });
    expect(image.style.getPropertyValue("--capture-duration")).toBe("10.00s");
  });

  it("changes the resting value every time the scroll starts", () => {
    document.body.innerHTML =
      '<a class="group"><div><img data-capture-hover /></div></a>';
    const image = document.querySelector("img");
    const card = document.querySelector("a");
    const ResizeObserver = class {
      observe() {}
    };
    const rest = () => image.style.getPropertyValue("--capture-rest");

    initCaptureHover(document, { ResizeObserver });
    card.dispatchEvent(new Event("pointerenter"));
    expect(rest()).toBe("0.01px");
    card.dispatchEvent(new Event("focusin"));
    expect(rest()).toBe("0px");
  });
});
