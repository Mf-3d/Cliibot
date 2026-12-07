import type { Server } from "node:http";
import type { Logger } from "@mf-3d/logger";
import type { Client } from "discord.js";
import type { Kysely } from "kysely";
import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import type { AnniversaryNotificationScheduler } from "../features/anniversary/anniversary-notification/scheduler.js";
import type { AnniversaryNotificationService } from "../features/anniversary/anniversary-notification/service.js";
import type { Database } from "./database/schema.js";
import { registerShutdownHandler } from "./shutdown-handler.js";

const originalExitCode = process.exitCode;

afterEach(() => {
  vi.restoreAllMocks();
  process.exitCode = originalExitCode;
});

describe("registerShutdownHandler", () => {
  let onceSpy: ReturnType<typeof vi.spyOn>;
  let callOrder: string[];

  let anniversaryNotificationService: AnniversaryNotificationService;
  let anniversaryNotificationScheduler: AnniversaryNotificationScheduler;
  let client: Client;
  let server: Server;
  let db: Kysely<Database>;
  let logger: Logger;

  beforeEach(() => {
    callOrder = [];
    onceSpy = vi.spyOn(process, "once").mockImplementation(() => process);

    anniversaryNotificationService = {
      stop: vi.fn(() => {
        callOrder.push("anniversaryNotificationService");
      }),
    } as unknown as AnniversaryNotificationService;

    anniversaryNotificationScheduler = {
      stop: vi.fn(() => {
        callOrder.push("anniversaryNotificationScheduler");
      }),
    } as unknown as AnniversaryNotificationScheduler;

    client = {
      destroy: vi.fn(() => {
        callOrder.push("client");
      }),
    } as unknown as Client;

    server = {
      close: vi.fn((callback) => {
        callOrder.push("server");
        callback();
      }),
    } as unknown as Server;

    db = {
      destroy: vi.fn(() => {
        callOrder.push("database");
      }),
    } as unknown as Kysely<Database>;

    logger = {
      info: vi.fn(),
      error: vi.fn(),
    } as unknown as Logger;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("Registers SIGINT and SIGTERM handlers", () => {
    registerShutdownHandler(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      db,
      logger
    );
    expect(onceSpy).toHaveBeenCalledWith("SIGINT", expect.any(Function));

    expect(onceSpy).toHaveBeenCalledWith("SIGTERM", expect.any(Function));
  });

  it("Closes resources in the correct order on successful shutdown", async () => {
    registerShutdownHandler(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      db,
      logger
    );

    const handler = onceSpy.mock.calls[0]?.[1];

    expect(handler).toBeTypeOf("function");

    if (!handler) {
      throw new Error("SIGINT handler was not registered.");
    }

    await handler("SIGINT");

    vi.waitFor(() => {
      expect(callOrder).toEqual([
        "anniversaryNotificationScheduler",
        "anniversaryNotificationService",
        "client",
        "server",
        "database",
      ]);
    });
  });

  it("Sets the exit code to 0 when all shutdown operations succeed", async () => {
    registerShutdownHandler(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      db,
      logger
    );

    const handler = onceSpy.mock.calls[0]?.[1];

    expect(handler).toBeTypeOf("function");

    if (!handler) {
      throw new Error("SIGINT handler was not registered.");
    }

    await handler("SIGINT");

    vi.waitFor(() => {
      expect(process.exitCode).toBe(0);
    });
  });

  it("Continues shutdown when client destruction fails", async () => {
    vi.mocked(client.destroy).mockImplementation(async () => {
      callOrder.push("client");
      return Promise.reject(new Error("Test error"));
    });

    registerShutdownHandler(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      db,
      logger
    );

    const handler = onceSpy.mock.calls[0]?.[1];

    expect(handler).toBeTypeOf("function");

    if (!handler) {
      throw new Error("SIGINT handler was not registered.");
    }

    await handler("SIGINT");

    vi.waitFor(() => {
      expect(callOrder).toEqual([
        "anniversaryNotificationScheduler",
        "anniversaryNotificationService",
        "client",
        "server",
        "database",
      ]);
      expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
      expect(client.destroy).toHaveBeenCalledTimes(1);
      expect(server.close).toHaveBeenCalledTimes(1);
      expect(db.destroy).toHaveBeenCalledTimes(1);
      expect(logger.error).toHaveBeenCalled();
      expect(process.exitCode).toBe(1);
    });
  });

  it("Continues shutdown when anniversary notification service stoppage fails", async () => {
    vi.mocked(anniversaryNotificationService.stop).mockImplementation(() => {
      callOrder.push("anniversaryNotificationService");
      throw new Error("Test error");
    });

    registerShutdownHandler(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      db,
      logger
    );

    const handler = onceSpy.mock.calls[0]?.[1];

    expect(handler).toBeTypeOf("function");

    if (!handler) {
      throw new Error("SIGINT handler was not registered.");
    }

    await handler("SIGINT");

    vi.waitFor(() => {
      expect(callOrder).toEqual([
        "anniversaryNotificationScheduler",
        "anniversaryNotificationService",
        "client",
        "server",
        "database",
      ]);
      expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
      expect(client.destroy).toHaveBeenCalledTimes(1);
      expect(server.close).toHaveBeenCalledTimes(1);
      expect(db.destroy).toHaveBeenCalledTimes(1);
      expect(logger.error).toHaveBeenCalled();
      expect(process.exitCode).toBe(1);
    });
  });

  it("Continues shutdown when server closure fails", async () => {
    vi.mocked(server.close).mockImplementation((callback) => {
      callOrder.push("server");

      callback?.(new Error("Test error"));

      return server;
    });

    registerShutdownHandler(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      db,
      logger
    );

    const handler = onceSpy.mock.calls[0]?.[1];

    expect(handler).toBeTypeOf("function");

    if (!handler) {
      throw new Error("SIGINT handler was not registered.");
    }

    await handler("SIGINT");

    vi.waitFor(() => {
      expect(callOrder).toEqual([
        "anniversaryNotificationScheduler",
        "anniversaryNotificationService",
        "client",
        "server",
        "database",
      ]);
      expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
      expect(client.destroy).toHaveBeenCalledTimes(1);
      expect(server.close).toHaveBeenCalledTimes(1);
      expect(db.destroy).toHaveBeenCalledTimes(1);
      expect(logger.error).toHaveBeenCalled();
      expect(process.exitCode).toBe(1);
    });
  });

  it("Sets the exit code to 1 when database destruction fails", async () => {
    vi.mocked(db.destroy).mockImplementation(async () => {
      callOrder.push("database");
      return Promise.reject(new Error("Test error"));
    });

    registerShutdownHandler(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      db,
      logger
    );

    const handler = onceSpy.mock.calls[0]?.[1];

    expect(handler).toBeTypeOf("function");

    if (!handler) {
      throw new Error("SIGINT handler was not registered.");
    }

    await handler("SIGINT");

    vi.waitFor(() => {
      expect(callOrder).toEqual([
        "anniversaryNotificationScheduler",
        "anniversaryNotificationService",
        "client",
        "server",
        "database",
      ]);
      expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
      expect(client.destroy).toHaveBeenCalledTimes(1);
      expect(server.close).toHaveBeenCalledTimes(1);
      expect(db.destroy).toHaveBeenCalledTimes(1);
      expect(logger.error).toHaveBeenCalled();
      expect(process.exitCode).toBe(1);
    });
  });

  it("Should prevent multiple shutdown executions", async () => {
    // Keep the Promise pending so the test can control
    // when the client destruction completes.
    let resolveDestroy!: () => void;

    vi.mocked(client.destroy).mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          callOrder.push("client");
          resolveDestroy = resolve;
        })
    );

    registerShutdownHandler(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      db,
      logger
    );

    const sigintHandler = onceSpy.mock.calls[0]?.[1];
    const sigtermHandler = onceSpy.mock.calls[1]?.[1];

    expect(sigintHandler).toBeTypeOf("function");
    expect(sigtermHandler).toBeTypeOf("function");

    if (!sigintHandler) {
      throw new Error("SIGINT handler was not registered.");
    }

    if (!sigtermHandler) {
      throw new Error("SIGTERM handler was not registered.");
    }

    // Start the first shutdown without waiting for it to complete.
    const firstShutdown = sigintHandler("SIGINT");

    // Attempt to start another shutdown while the first one is still running.
    await sigtermHandler("SIGTERM");

    vi.waitFor(async () => {
      expect(anniversaryNotificationScheduler.stop).toHaveBeenCalledTimes(1);
      expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
      expect(client.destroy).toHaveBeenCalledTimes(1);
      expect(server.close).toHaveBeenCalledTimes(0);
      expect(db.destroy).toHaveBeenCalledTimes(0);

      resolveDestroy();
      await firstShutdown;

      expect(anniversaryNotificationScheduler.stop).toHaveBeenCalledTimes(1);
      expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
      expect(client.destroy).toHaveBeenCalledTimes(1);
      expect(server.close).toHaveBeenCalledTimes(1);
      expect(db.destroy).toHaveBeenCalledTimes(1);
    });
  });
});
