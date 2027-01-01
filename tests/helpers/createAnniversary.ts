import type { Anniversary } from "../../src/features/anniversary/anniversary/model.js";

export function createAnniversary(index: number): Anniversary {
  return {
    id: `anniversary-${index}`,
    name: `記念日${index}`,
    date: {
      month: 1,
      day: index,
    },
    guildId: "guild-1",
    channelId: "channel-1",
  };
}