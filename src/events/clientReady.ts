import type { Logger } from "@mf-3d/logger";
import type { Client } from "discord.js";
import type { Command } from "@/commands/Command.js";
import { registerCommands } from "@/infrastructure/discord/registerCommands.js";

export function registerClientReadyEvent(
  client: Client,
  logger: Logger,
  commands: Command[],
  token: string,
  isDev: boolean,
  clientId: string,
  devGuildId: string | null,
  onReady: () => Promise<void>
): Promise<void> {
  return new Promise((resolve, reject) => {
    client.once("clientReady", async () => {
      logger.info(`Logged in as: ${client.user?.tag}`);

      try {
        await registerCommands(commands, token, isDev, clientId, devGuildId);
        await onReady();
        resolve();
      } catch (error) {
        reject(error);
      }
    });
  });
}
