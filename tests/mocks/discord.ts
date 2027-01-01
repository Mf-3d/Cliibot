import { Mock, vi } from "vitest";

type ChannelMock = {
  permissionsFor: Mock;
  isSendable: Mock;
  send: Mock;
};

type GuildMock = {
  channels: {
    fetch: Mock;
  };
  members: {
    fetch: Mock;
  };
};

type ClientMock = {
  user: {
    id: string;
  };
  guilds: {
    fetch: Mock;
  };
};

export const channelMock: ChannelMock = {
  permissionsFor: vi.fn(),
  isSendable: vi.fn(),
  send: vi.fn(),
};

export const guildMock: GuildMock = {
  channels: {
    fetch: vi.fn(),
  },
  members: {
    fetch: vi.fn(),
  },
};

export const clientMock: ClientMock = {
  user: {
    id: "bot-id",
  },
  guilds: {
    fetch: vi.fn(),
  },
};

export const botMemberMock = {};
