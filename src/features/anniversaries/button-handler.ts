import type { Logger } from "@mf-3d/logger";
import { MessageFlags, type ButtonInteraction } from "discord.js";
import { buildAnniversariesResponse } from "./buildAnniversaryResponse.js";
import type { AnniversariesUseCase } from "./usecase.js";
import type { ButtonHandler } from "@/commands/ButtonHandler.js";

export class AnniversariesButtonHandler implements ButtonHandler {
  customId = /^anniversaries:(previous|next):(\d+)$/;

  constructor(
    private readonly useCase: AnniversariesUseCase,
    private readonly logger: Logger
  ) {}

  async execute(interaction: ButtonInteraction): Promise<void> {
    const match = interaction.customId.match(this.customId);

    if (!match) {
      return;
    }

    const [, action, pageString] = match;
    const currentPage = Number(pageString);

    const nextPage = action === "previous" ? currentPage - 1 : currentPage + 1;

    if (!interaction.guildId) {
      await interaction.reply({
        content: "😟 この操作はサーバー内でのみ使用できます。",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    try {
      const components = buildAnniversariesResponse(this.useCase, interaction.guildId, nextPage);

      await interaction.update({
        components,
      });
    } catch (error) {
      this.logger.error(
        "Failed to execute AnniversariesButtonHandler:",
        error instanceof Error ? error : new Error(String(error))
      );

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({
          content: "🛑 エラーが発生しました",
          flags: MessageFlags.Ephemeral,
        });
      } else {
        await interaction.reply({
          content: "🛑 エラーが発生しました",
          flags: MessageFlags.Ephemeral,
        });
      }
    }
  }
}
