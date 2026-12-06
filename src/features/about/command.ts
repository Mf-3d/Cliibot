import type { Logger } from "@mf-3d/logger";
import { type ChatInputCommandInteraction, MessageFlags } from "discord.js";
import { buildComponents } from "./components.js";
import { formatBotInfo } from "./format.js";
import type { AboutUseCase } from "./usecase.js";
import type { Command } from "@/commands/Command.js";

export class AboutCommand implements Command {
  name = "about";
  description = "Botの情報を表示します";

  constructor(
    private readonly useCase: AboutUseCase,
    private readonly logger: Logger
  ) {}

  async execute(interaction: ChatInputCommandInteraction) {
    try {
      const info = this.useCase.getBotInfo();
      const viewModel = formatBotInfo(info);
      const components = buildComponents(viewModel);
      await interaction.reply({
        components: [components],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (err: unknown) {
      console.error(err);
      this.logger.error(
        "Failed to execute AboutCommand:",
        typeof err === "string" ? err : String(err)
      );
      await interaction.reply({
        content: "🛑 エラーが発生しました",
        flags: MessageFlags.Ephemeral,
      });
    }
  }
}
