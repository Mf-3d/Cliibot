import { describe, expect, it } from "vitest";
import type { Anniversary } from "../anniversary/anniversary/model.js";
import { formatAnniversaries } from "./format.js";
import { createAnniversary } from "../../../tests/helpers/createAnniversary.js";

describe("formatAnniversaries()", () => {
  it("Formats the title", () => {
    const result = formatAnniversaries([], 0);

    expect(result.title).toBe("🗓️ 記念日一覧");
  });

  it("Formats anniversary name", () => {
    const anniversaries: Anniversary[] = [createAnniversary(1)];

    const result = formatAnniversaries(anniversaries, 1);

    expect(result.items[0].name).toBe("記念日1");
  });

  it("Formats anniversary date", () => {
    const anniversaries: Anniversary[] = [createAnniversary(1)];

    const result = formatAnniversaries(anniversaries, 1);

    expect(result.items[0].date).toBe("1月1日");
  });

  it("Limits items to 10 per page", () => {
    const anniversaries = Array.from({ length: 11 }, (_, index) => createAnniversary(index + 1));

    const result = formatAnniversaries(anniversaries, 1);

    expect(result.items).toHaveLength(10);
  });

  it("Formats the second page", () => {
    const anniversaries = Array.from({ length: 11 }, (_, index) => createAnniversary(index + 1));

    const result = formatAnniversaries(anniversaries, 2);

    expect(result.items).toHaveLength(1);
    expect(result.items[0].name).toBe("記念日11");
    expect(result.currentPage).toBe(2);
    expect(result.totalPages).toBe(2);
  });

  it("Clamps page to the last page", () => {
    const anniversaries = Array.from({ length: 11 }, (_, index) => createAnniversary(index + 1));

    const result = formatAnniversaries(anniversaries, 99);

    expect(result.currentPage).toBe(2);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].name).toBe("記念日11");
  });

  it("Clamps page to the first page", () => {
    const anniversaries = [createAnniversary(1)];

    const result = formatAnniversaries(anniversaries, 0);

    expect(result.currentPage).toBe(1);
    expect(result.items).toHaveLength(1);
  });

  it("Returns empty items when no anniversaries exist", () => {
    const result = formatAnniversaries([], 1);

    expect(result.items).toHaveLength(0);
    expect(result.currentPage).toBe(0);
    expect(result.totalPages).toBe(0);
  });
});
