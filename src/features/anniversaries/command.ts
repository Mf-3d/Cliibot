import type { Logger } from "@mf-3d/logger";
import { MessageFlags, type ChatInputCommandInteraction } from "discord.js";
import { buildAnniversariesResponse } from "./buildAnniversaryResponse.js";
import type { AnniversariesUseCase } from "./usecase.js";
import type { Command } from "@/commands/Command.js";

export class AnniversariesCommand implements Command {
  name = "anniversaries";
  description = "このサーバーの記念日一覧を表示します";

  constructor(
    private readonly useCase: AnniversariesUseCase,
    private readonly logger: Logger
  ) {}

  async execute(interaction: ChatInputCommandInteraction): Promise<void> {
    if (!interaction.guildId) {
      await interaction.reply({
        content: "😟 このコマンドはサーバー内でのみ使用できます。",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    try {
      const components = buildAnniversariesResponse(this.useCase, interaction.guildId, 1);

      await interaction.reply({
        components,
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (error) {
      this.logger.error(
        "Failed to execute AnniversariesCommand:",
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
