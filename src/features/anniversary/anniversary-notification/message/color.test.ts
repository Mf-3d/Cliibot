import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAnniversaryColor } from "./color.js";

describe("getAnniversaryColor", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2025-01-01T00:00:00+09:00"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    { month: 1, day: 1, expected: [2, 169, 247] },
    { month: 4, day: 1, expected: [48, 189, 68] },
    { month: 10, day: 1, expected: [229, 130, 18] },
    { month: 11, day: 1, expected: [254, 102, 82] },
    { month: 12, day: 31, expected: [253, 97, 120] },
  ])("should generate the expected color for $month/$day", ({ month, day, expected }) => {
    expect(getAnniversaryColor({ month, day })).toEqual(expected);
  });

  it("should generate the expected color for February 14 in a leap year", () => {
    vi.setSystemTime(new Date("2024-01-01T00:00:00+09:00"));
    expect(getAnniversaryColor({ month: 2, day: 14 })).toEqual([29, 180, 179]);
  });

  it("should generate the expected color for February 29 in a leap year", () => {
    vi.setSystemTime(new Date("2024-01-01T00:00:00+09:00"));

    expect(getAnniversaryColor({ month: 2, day: 29 })).toEqual([23, 183, 159]);
  });
});
