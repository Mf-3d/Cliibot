import type { Logger } from "@mf-3d/logger";
import type { Client } from "discord.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { registerClientReadyEvent } from "./clientReady.js";
import { registerCommands } from "@/infrastructure/discord/registerCommands.js";

vi.mock("@/infrastructure/discord/registerCommands.js", () => ({
  registerCommands: vi.fn().mockResolvedValue(undefined),
}));

describe("registerClientReadyEvent()", () => {
  let client: Client;
  let logger: Logger;
  let onReady: () => Promise<void>;
  let clientReadyCallback: (() => Promise<void>) | undefined;

  beforeEach(() => {
    clientReadyCallback = undefined;

    client = {
      once: vi.fn((_event, callback: () => Promise<void>) => {
        clientReadyCallback = callback;
      }),
      user: {
        tag: "TestBot#0000",
      },
    } as unknown as Client;

    logger = {
      info: vi.fn(),
    } as unknown as Logger;

    onReady = vi.fn().mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it("Should resolve after clientReady callback completes", async () => {
    const promise = registerClientReadyEvent(
      client,
      logger,
      [],
      "test-token",
      true,
      "test-client-id",
      null,
      onReady
    );

    await clientReadyCallback?.();

    await expect(promise).resolves.toBeUndefined();

    expect(registerCommands).toHaveBeenCalledOnce();

    expect(onReady).toHaveBeenCalledOnce();
  });

  it("Should reject when command registration fails", async () => {
    vi.mocked(registerCommands).mockRejectedValueOnce(new Error("Command registration failed"));

    const promise = registerClientReadyEvent(
      client,
      logger,
      [],
      "test-token",
      true,
      "test-client-id",
      null,
      onReady
    );

    await clientReadyCallback?.();

    await expect(promise).rejects.toThrow("Command registration failed");

    expect(onReady).not.toHaveBeenCalled();
  });

  it("Should reject when onReady fails", async () => {
    onReady = vi.fn().mockRejectedValue(new Error("Ready initialization failed"));

    const promise = registerClientReadyEvent(
      client,
      logger,
      [],
      "test-token",
      true,
      "test-client-id",
      null,
      onReady
    );

    await clientReadyCallback?.();

    await expect(promise).rejects.toThrow("Ready initialization failed");

    expect(registerCommands).toHaveBeenCalledOnce();
    expect(onReady).toHaveBeenCalledOnce();
  });
});
