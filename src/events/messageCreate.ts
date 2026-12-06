import type { Logger } from "@mf-3d/logger";
import type { Client } from "discord.js";

export function registerMessageCreateEvent(client: Client, logger: Logger) {
  client.on("messageCreate", (message) => {
    if (message.author.bot) return;

    if (message.content === "ping") {
      logger.info(`💬 Message from ${message.author.tag}: ${message.content}`);
      try {
        void message.reply("pong!");
      } catch (error) {
        logger.error(
          `Failed to reply message from "${message.author.tag}":`,
          error instanceof Error ? error : new Error(String(error))
        );

        void message.reply("**🛑 エラーが発生しました**").catch(() => {});
      }
    }
  });
}
