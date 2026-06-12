import { describe, expect, it } from "vitest";
import { classifyLicenseText } from "./licenses";

describe("classifyLicenseText", () => {
  it("recognizes MIT terms", () => {
    expect(classifyLicenseText("Permission is hereby granted, free of charge").license).toBe("MIT");
  });

  it("does not guess unknown licenses", () => {
    expect(classifyLicenseText("Copyright Example Corp").license).toBe("Unknown");
  });
});
