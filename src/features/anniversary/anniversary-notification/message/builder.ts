import {
  ContainerBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from "discord.js";
import type { Anniversary } from "../../anniversary/model.js";
import { getAnniversaryColor } from "./color.js";

export function buildAnniversaryComponents(anniversary: Anniversary): ContainerBuilder {
  const container = new ContainerBuilder();

  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`## 今日は「${anniversary.name}」です！🎉`)
  );

  if (anniversary.description) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(anniversary.description)
    );
  }

  container.addSeparatorComponents(
    new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Large)
  );

  container.addTextDisplayComponents([
    new TextDisplayBuilder().setContent(`-# <t:${Math.floor(Date.now() / 1000)}:s>`),
  ]);

  container.setAccentColor(
    getAnniversaryColor({
      month: new Date().getMonth() + 1,
      day: new Date().getDate(),
    })
  );

  return container;
}
