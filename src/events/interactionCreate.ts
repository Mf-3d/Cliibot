import type { Logger } from "@mf-3d/logger";
import type { Client } from "discord.js";
import type { Command } from "@/commands/Command.js";

export function registerInteractionEvent(client: Client, logger: Logger, commands: Command[]) {
  client.on("interactionCreate", (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    try {
      const command = commands.find((c) => c.name === interaction.commandName);
      void command?.execute(interaction);
    } catch (error) {
      logger.error(
        `Failed to reply interaction: "${interaction.commandName}":`,
        error instanceof Error ? error : new Error(String(error))
      );

      // interaction がすでに返信済みの場合は followUp を使う
      if (interaction.replied || interaction.deferred) {
        void interaction
          .followUp({
            content: "**🛑 エラーが発生しました**",
            ephemeral: true,
          })
          .catch(() => {}); // ここでも失敗する可能性あり
      } else {
        void interaction
          .reply({
            content: "**🛑 エラーが発生しました**",
            ephemeral: true,
          })
          .catch(() => {});
      }
    }
  });
}
