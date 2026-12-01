import { afterEach, describe, expect, it } from "vitest";

import { cssEasing } from "./easing.js";

afterEach(() => {
  document.documentElement.removeAttribute("style");
});

describe("css easing", () => {
  it("reads an easing token from the root", () => {
    document.documentElement.style.setProperty(
      "--ease-brand",
      " cubic-bezier(0.16, 1, 0.3, 1)",
    );
    expect(cssEasing("--ease-brand")).toBe("cubic-bezier(0.16, 1, 0.3, 1)");
  });

  it("returns undefined when the token is missing", () => {
    expect(cssEasing("--ease-missing")).toBeUndefined();
  });
});
