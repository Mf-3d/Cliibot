import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Anniversary } from "../anniversary/anniversary/model.js";
import type { AnniversaryRepository } from "../anniversary/anniversary/repository.js";
import { AnniversariesUseCase } from "./usecase.js";

describe("AnniversariesUseCase", () => {
  let anniversaryRepository: AnniversaryRepository;
  let usecase: AnniversariesUseCase;

  beforeEach(() => {
    anniversaryRepository = {
      findAll: vi.fn(),
    } as unknown as AnniversaryRepository;

    usecase = new AnniversariesUseCase(anniversaryRepository);
  });

  it("Should return anniversaries belonging to the specified guild", () => {
    const anniversaries: Anniversary[] = [
      {
        id: "anniversary-1",
        name: "Test Anniversary 1",
        date: { month: 1, day: 1 },
        guildId: "guild-1",
        channelId: "channel-1",
      },
      {
        id: "anniversary-2",
        name: "Test Anniversary 2",
        date: { month: 2, day: 2 },
        guildId: "guild-2",
        channelId: "channel-2",
      },
    ];

    vi.mocked(anniversaryRepository.findAll).mockReturnValue(anniversaries);

    const result = usecase.getAnniversaries("guild-1");

    expect(result).toHaveLength(1);
    expect(result[0]).toEqual(anniversaries[0]);
  });

  it("Should sort anniversaries by month and day", () => {
    const anniversaries: Anniversary[] = [
      {
        id: "anniversary-1",
        name: "March Anniversary",
        date: { month: 3, day: 15 },
        guildId: "guild-1",
        channelId: "channel-1",
      },
      {
        id: "anniversary-2",
        name: "January Anniversary",
        date: { month: 1, day: 20 },
        guildId: "guild-1",
        channelId: "channel-1",
      },
      {
        id: "anniversary-3",
        name: "January Anniversary 2",
        date: { month: 1, day: 5 },
        guildId: "guild-1",
        channelId: "channel-1",
      },
    ];

    vi.mocked(anniversaryRepository.findAll).mockReturnValue(anniversaries);

    const result = usecase.getAnniversaries("guild-1");

    expect(result.map((anniversary) => anniversary.id)).toEqual([
      "anniversary-3",
      "anniversary-2",
      "anniversary-1",
    ]);
  });

  it("Should keep anniversaries with the same date", () => {
    const anniversaries: Anniversary[] = [
      {
        id: "anniversary-1",
        name: "Anniversary 1",
        date: { month: 5, day: 10 },
        guildId: "guild-1",
        channelId: "channel-1",
      },
      {
        id: "anniversary-2",
        name: "Anniversary 2",
        date: { month: 5, day: 10 },
        guildId: "guild-1",
        channelId: "channel-1",
      },
    ];

    vi.mocked(anniversaryRepository.findAll).mockReturnValue(anniversaries);

    const result = usecase.getAnniversaries("guild-1");

    expect(result).toHaveLength(2);
    expect(result.map((anniversary) => anniversary.id)).toEqual(["anniversary-1", "anniversary-2"]);
  });

  it("Should return an empty array when no anniversaries exist", () => {
    vi.mocked(anniversaryRepository.findAll).mockReturnValue([]);

    const result = usecase.getAnniversaries("guild-1");

    expect(result).toEqual([]);
  });

  it("Should not mutate the original anniversaries array", () => {
    const anniversaries: Anniversary[] = [
      {
        id: "anniversary-1",
        name: "March Anniversary",
        date: { month: 3, day: 15 },
        guildId: "guild-1",
        channelId: "channel-1",
      },
      {
        id: "anniversary-2",
        name: "January Anniversary",
        date: { month: 1, day: 20 },
        guildId: "guild-1",
        channelId: "channel-1",
      },
    ];

    vi.mocked(anniversaryRepository.findAll).mockReturnValue(anniversaries);

    const originalOrder = [...anniversaries];

    usecase.getAnniversaries("guild-1");

    expect(anniversaries).toEqual(originalOrder);
  });
});
