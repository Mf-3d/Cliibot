import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  TextDisplayBuilder,
} from "discord.js";
import type { AnniversariesViewModel } from "./types.js";

export function buildAnniversariesComponents(view: AnniversariesViewModel) {
  const components = [];

  components.push(new TextDisplayBuilder().setContent(`## ${view.title}`));

  for (const item of view.items) {
    components.push(
      new ContainerBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `**${item.date}**: ${item.name} ${item.description ? `— ${item.description}` : ""}`
          )
        )
        .setAccentColor(item.color)
    );
  }

  components.push(
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId(`anniversaries:previous:${view.currentPage}`)
        .setEmoji("⬅️")
        .setLabel("前のページ")
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(view.currentPage <= 1),

      new ButtonBuilder()
        .setCustomId(`anniversaries:next:${view.currentPage}`)
        .setEmoji("➡️")
        .setLabel("次のページ")
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(view.currentPage >= view.totalPages)
    )
  );

  return components;
}
