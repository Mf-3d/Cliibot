import type { Logger } from "@mf-3d/logger";
import { MessageFlags, type Client, type Interaction } from "discord.js";
import type { ButtonHandler } from "@/commands/ButtonHandler.js";
import type { Command } from "@/commands/Command.js";

export function registerInteractionEvent(
  client: Client,
  logger: Logger,
  commands: Command[],
  buttonHandlers: ButtonHandler[]
) {
  client.on("interactionCreate", (interaction) => {
    void handleInteraction(interaction, commands, buttonHandlers, logger);
  });
}

async function handleInteraction(
  interaction: Interaction,
  commands: Command[],
  buttonHandlers: ButtonHandler[],
  logger: Logger
): Promise<void> {
  if (!interaction.isChatInputCommand() && !interaction.isButton()) {
    return;
  }

  try {
    if (interaction.isChatInputCommand()) {
      const command = commands.find((command) => command.name === interaction.commandName);

      await command?.execute(interaction);
      return;
    }

    if (interaction.isButton()) {
      const handler = buttonHandlers.find((handler) =>
        typeof handler.customId === "string"
          ? handler.customId === interaction.customId
          : handler.customId.test(interaction.customId)
      );

      await handler?.execute(interaction);
    }
  } catch (error) {
    logger.error(
      "Failed to handle interaction:",
      error instanceof Error ? error : new Error(String(error))
    );

    if (interaction.replied || interaction.deferred) {
      await interaction
        .followUp({
          content: "**🛑 エラーが発生しました**",
          flags: MessageFlags.Ephemeral,
        })
        .catch(() => {});
    } else {
      await interaction
        .reply({
          content: "**🛑 エラーが発生しました**",
          flags: MessageFlags.Ephemeral,
        })
        .catch(() => {});
    }
  }
}
