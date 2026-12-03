import { vi } from "vitest";

export const channelMock = {
  permissionsFor: vi.fn(),
  isSendable: vi.fn(),
  send: vi.fn(),
};

export const guildMock = {
  channels: {
    fetch: vi.fn(),
  },
  members: {
    fetch: vi.fn(),
  },
};

export const clientMock = {
  user: {
    id: "bot-id",
  },
  guilds: {
    fetch: vi.fn(),
  },
};

export const botMemberMock = {};