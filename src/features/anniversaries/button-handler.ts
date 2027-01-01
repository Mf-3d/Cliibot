import { MessageFlags, type ButtonInteraction } from "discord.js";
import { buildAnniversariesComponents } from "./components.js";
import { formatAnniversaries } from "./format.js";
import type { AnniversariesUseCase } from "./usecase.js";
import type { ButtonHandler } from "@/commands/ButtonHandler.js";

export class AnniversariesButtonHandler implements ButtonHandler {
  customId = /^anniversaries:(previous|next):(\d+)$/;

  constructor(private readonly useCase: AnniversariesUseCase) {}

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

    const anniversaries = this.useCase.getAnniversaries(interaction.guildId);

    const viewModel = formatAnniversaries(anniversaries, nextPage);
    const components = buildAnniversariesComponents(viewModel);

    await interaction.update({
      components,
    });
  }
}
