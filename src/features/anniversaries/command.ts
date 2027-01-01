import type { Logger } from "@mf-3d/logger";
import { MessageFlags, type ChatInputCommandInteraction } from "discord.js";
import { buildAnniversariesComponents } from "./components.js";
import { formatAnniversaries } from "./format.js";
import type { AnniversariesUseCase } from "./usecase.js";
import type { Command } from "@/commands/Command.js";

export class AnniversariesCommand implements Command {
  name = "anniversaries";
  description = "このサーバーの記念日一覧を表示します";

  constructor(
    private readonly useCase: AnniversariesUseCase,
    private readonly logger: Logger
  ) {}

  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guildId) {
      await interaction.reply({
        content: "😟 このコマンドはサーバー内でのみ使用できます。",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const anniversaries = this.useCase.getAnniversaries(interaction.guildId);
    const viewModel = formatAnniversaries(anniversaries, 1);
    const components = buildAnniversariesComponents(viewModel);

    await interaction.reply({
      components,
      flags: MessageFlags.IsComponentsV2,
    });
  }
}
