export type Anniversary = {
  id: string;
  name: string;
  description?: string;
  date: {
    month: number;
    day: number;
  };
  guildId: string;
  channelId: string;
};
