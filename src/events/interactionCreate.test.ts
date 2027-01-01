import type { Logger } from "@mf-3d/logger";
import { MessageFlags, type Client, type Interaction } from "discord.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Command } from "../commands/Command.js";
import type { ButtonHandler } from "../commands/ButtonHandler.js";
import { registerInteractionEvent } from "./interactionCreate.js";

describe("registerInteractionEvent()", () => {
  let client: Client;
  let logger: Logger;
  let commands: Command[];
  let buttonHandlers: ButtonHandler[];
  let interactionCallback: ((interaction: Interaction) => void) | undefined;

  beforeEach(() => {
    interactionCallback = undefined;

    client = {
      on: vi.fn((_event, callback) => {
        interactionCallback = callback;
      }),
    } as unknown as Client;

    logger = {
      error: vi.fn(),
    } as unknown as Logger;

    commands = [];
    buttonHandlers = [];
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("Should execute the matching command", async () => {
    const execute = vi.fn().mockResolvedValue(undefined);

    const command = {
      name: "about",
      description: "Botの情報を表示します",
      execute,
    };

    commands.push(command);

    registerInteractionEvent(client, logger, commands, buttonHandlers);

    const interaction = {
      isChatInputCommand: () => true,
      isButton: () => false,
      commandName: "about",
    };

    interactionCallback?.(interaction as unknown as Interaction);

    await vi.waitFor(() => {
      expect(execute).toHaveBeenCalledOnce();
    });

    expect(execute).toHaveBeenCalledWith(interaction);
  });

  it("Should execute the matching button handler", async () => {
    const execute = vi.fn().mockResolvedValue(undefined);

    const buttonHandler: ButtonHandler = {
      customId: "anniversaries:next",
      execute,
    };

    buttonHandlers.push(buttonHandler);

    registerInteractionEvent(client, logger, commands, buttonHandlers);

    const interaction = {
      isChatInputCommand: () => false,
      isButton: () => true,
      customId: "anniversaries:next",
    };

    interactionCallback?.(interaction as unknown as Interaction);

    await vi.waitFor(() => {
      expect(execute).toHaveBeenCalledOnce();
    });

    expect(execute).toHaveBeenCalledWith(interaction);
  });

  it("Should ignore unknown commands", async () => {
    registerInteractionEvent(client, logger, commands, buttonHandlers);

    const interaction = {
      isChatInputCommand: () => true,
      commandName: "unknown",
    };

    interactionCallback?.(interaction as unknown as Interaction);

    await Promise.resolve();

    expect(logger.error).not.toHaveBeenCalled();
  });

  it("Should ignore unknown buttons", async () => {
    registerInteractionEvent(client, logger, commands, buttonHandlers);

    const interaction = {
      isChatInputCommand: () => false,
      isButton: () => true,
      customId: "unknown:button",
    };

    interactionCallback?.(interaction as unknown as Interaction);

    await Promise.resolve();

    expect(logger.error).not.toHaveBeenCalled();
  });

  it("Should reply with an error message when command execution fails", async () => {
    const error = new Error("Command execution error");
    const execute = vi.fn().mockRejectedValue(error);

    commands.push({
      name: "about",
      description: "Botの情報を表示します",
      execute,
    });

    registerInteractionEvent(client, logger, commands, buttonHandlers);

    const interaction = {
      isChatInputCommand: () => true,
      isButton: () => false,
      commandName: "about",
      replied: false,
      deferred: false,
      reply: vi.fn().mockResolvedValue(undefined),
    };

    interactionCallback?.(interaction as unknown as Interaction);

    await vi.waitFor(() => {
      expect(logger.error).toHaveBeenCalledOnce();
    });

    expect(logger.error).toHaveBeenCalledWith("Failed to handle interaction:", error);

    expect(interaction.reply).toHaveBeenCalledWith({
      content: "**🛑 エラーが発生しました**",
      flags: MessageFlags.Ephemeral,
    });
  });

  it("Should follow up with an error message when command execution fails after replying", async () => {
    const error = new Error("Command execution error");
    const execute = vi.fn().mockRejectedValue(error);

    commands.push({
      name: "about",
      description: "Botの情報を表示します",
      execute,
    });

    registerInteractionEvent(client, logger, commands, buttonHandlers);

    const interaction = {
      isChatInputCommand: () => true,
      isButton: () => false,
      commandName: "about",
      replied: true,
      deferred: false,
      followUp: vi.fn().mockResolvedValue(undefined),
    };

    interactionCallback?.(interaction as unknown as Interaction);

    await vi.waitFor(() => {
      expect(interaction.followUp).toHaveBeenCalledOnce();
    });

    expect(interaction.followUp).toHaveBeenCalledWith({
      content: "**🛑 エラーが発生しました**",
      flags: MessageFlags.Ephemeral,
    });

    expect(logger.error).toHaveBeenCalledOnce();
  });

  it("Should reply with an error message when button execution fails", async () => {
    const error = new Error("Button execution error");
    const execute = vi.fn().mockRejectedValue(error);

    buttonHandlers.push({
      customId: "anniversaries:next",
      execute,
    });

    registerInteractionEvent(client, logger, commands, buttonHandlers);

    const interaction = {
      isChatInputCommand: () => false,
      isButton: () => true,
      customId: "anniversaries:next",
      replied: false,
      deferred: false,
      reply: vi.fn().mockResolvedValue(undefined),
    };

    interactionCallback?.(interaction as unknown as Interaction);

    await vi.waitFor(() => {
      expect(logger.error).toHaveBeenCalledOnce();
    });

    expect(interaction.reply).toHaveBeenCalledWith({
      content: "**🛑 エラーが発生しました**",
      flags: MessageFlags.Ephemeral,
    });
  });

  it("Should follow up with an error message when command execution fails after deferring", async () => {
    const error = new Error("Command execution error");
    const execute = vi.fn().mockRejectedValue(error);

    commands.push({
      name: "about",
      description: "Botの情報を表示します",
      execute,
    });

    registerInteractionEvent(client, logger, commands, buttonHandlers);

    const interaction = {
      isChatInputCommand: () => true,
      isButton: () => false,
      commandName: "about",
      replied: false,
      deferred: true,
      followUp: vi.fn().mockResolvedValue(undefined),
    };

    interactionCallback?.(interaction as unknown as Interaction);

    await vi.waitFor(() => {
      expect(interaction.followUp).toHaveBeenCalledOnce();
    });

    expect(interaction.followUp).toHaveBeenCalledWith({
      content: "**🛑 エラーが発生しました**",
      flags: MessageFlags.Ephemeral,
    });

    expect(logger.error).toHaveBeenCalledOnce();
  });

  it("Should execute a handler when its RegExp customId matches", async () => {
    const execute = vi.fn().mockResolvedValue(undefined);

    const buttonHandlers: ButtonHandler[] = [
      {
        customId: /^anniversaries:(previous|next):(\d+)$/,
        execute,
      },
    ];

    registerInteractionEvent(client, logger, commands, buttonHandlers);

    const interaction = {
      isChatInputCommand: () => false,
      isButton: () => true,
      customId: "anniversaries:next:2",
    };

    interactionCallback?.(interaction as unknown as Interaction);

    await vi.waitFor(() => {
      expect(execute).toHaveBeenCalledOnce();
    });

    expect(execute).toHaveBeenCalledWith(interaction);
  });

  it("Should not execute a handler when its RegExp customId does not match", async () => {
    const execute = vi.fn().mockResolvedValue(undefined);

    const buttonHandlers: ButtonHandler[] = [
      {
        customId: /^anniversaries:(previous|next):(\d+)$/,
        execute,
      },
    ];

    registerInteractionEvent(client, logger, commands, buttonHandlers);

    const interaction = {
      isChatInputCommand: () => false,
      isButton: () => true,
      customId: "anniversaries:unknown:2",
    };

    interactionCallback?.(interaction as unknown as Interaction);

    expect(execute).not.toHaveBeenCalled();
  });
});
