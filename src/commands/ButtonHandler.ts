import type { ButtonInteraction } from "discord.js";

export interface ButtonHandler {
  customId: string | RegExp;
  execute(interaction: ButtonInteraction): Promise<void>;
}
