import { beforeEach, describe, expect, it, vi } from "vitest";
import { MessageFlags, type ButtonInteraction } from "discord.js";

import { AnniversariesButtonHandler } from "./button-handler.js";
import { AnniversariesUseCase } from "./usecase.js";
import { createAnniversary } from "../../../tests/helpers/createAnniversary.js";

let useCase: AnniversariesUseCase;
let interaction: ButtonInteraction;
let handler: AnniversariesButtonHandler;

beforeEach(() => {
  useCase = {
    getAnniversaries: vi
      .fn()
      .mockReturnValue(Array.from({ length: 21 }, (_, index) => createAnniversary(index + 1))),
  } as unknown as AnniversariesUseCase;

  interaction = {
    customId: "anniversaries:next:2",
    guildId: "test-guild",
    update: vi.fn().mockResolvedValue(undefined),
    reply: vi.fn().mockResolvedValue(undefined),
  } as unknown as ButtonInteraction;

  handler = new AnniversariesButtonHandler(useCase);
});

describe("AnniversariesButtonHandler", () => {
  it("Should move to the next page", async () => {
    interaction.customId = "anniversaries:next:2";

    await handler.execute(interaction);

    expect(interaction.update).toHaveBeenCalledWith(
      expect.objectContaining({
        components: expect.any(Array),
      })
    );
    expect(useCase.getAnniversaries).toHaveBeenCalledWith("test-guild");
    expect(interaction.update).toHaveBeenCalledOnce();
  });

  it("Should move to the previous page", async () => {
    interaction.customId = "anniversaries:previous:2";

    await handler.execute(interaction);

    expect(interaction.update).toHaveBeenCalledWith(
      expect.objectContaining({
        components: expect.any(Array),
      })
    );
    expect(useCase.getAnniversaries).toHaveBeenCalledWith("test-guild");
    expect(interaction.update).toHaveBeenCalledOnce();
  });

  it("Should reject interactions outside a guild", async () => {
    interaction.guildId = null;

    await handler.execute(interaction);

    expect(interaction.reply).toHaveBeenCalledWith(
      expect.objectContaining({
        content: "😟 この操作はサーバー内でのみ使用できます。",
        flags: MessageFlags.Ephemeral,
      })
    );
    expect(interaction.update).not.toHaveBeenCalled();
  });

  it("Should ignore invalid custom IDs", async () => {
    interaction.customId = "invalid-button";

    await handler.execute(interaction);

    expect(interaction.update).not.toHaveBeenCalled();
    expect(interaction.reply).not.toHaveBeenCalled();
  });

  it("Should stay on the first page when moving to the previous page from page 1", async () => {
    interaction.customId = "anniversaries:previous:1";

    await handler.execute(interaction);

    expect(interaction.update).toHaveBeenCalledOnce();
    expect(interaction.update).toHaveBeenCalledWith(
      expect.objectContaining({
        components: expect.any(Array),
      })
    );
  });

  it("Should stay on the last page when moving to the next page from the last page", async () => {
    interaction.customId = "anniversaries:next:3";

    await handler.execute(interaction);

    expect(interaction.update).toHaveBeenCalledOnce();
    expect(interaction.update).toHaveBeenCalledWith(
      expect.objectContaining({
        components: expect.any(Array),
      })
    );
  });
});
