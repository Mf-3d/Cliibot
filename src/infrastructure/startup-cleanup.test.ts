import type { Server } from "node:http";
import type { Logger } from "@mf-3d/logger";
import type { Client } from "discord.js";
import type { Kysely } from "kysely";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AnniversaryNotificationScheduler } from "../features/anniversary/anniversary-notification/scheduler";
import type { AnniversaryNotificationService } from "../features/anniversary/anniversary-notification/service";
import type { Database } from "./database/schema";
import { cleanupStartupResources } from "./startup-cleanup";

describe("cleanupStartupResources", () => {
  let callOrder: string[];

  let anniversaryNotificationService: AnniversaryNotificationService;
  let anniversaryNotificationScheduler: AnniversaryNotificationScheduler;
  let client: Client;
  let server: Server;
  let db: Kysely<Database>;
  let logger: Logger;

  beforeEach(() => {
    callOrder = [];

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

  it("Cleans up startup resources", async () => {
    await cleanupStartupResources(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      db,
      logger
    );

    expect(callOrder).toEqual([
      "anniversaryNotificationScheduler",
      "anniversaryNotificationService",
      "client",
      "server",
      "database",
    ]);
    expect(server.close).toHaveBeenCalledTimes(1);
    expect(client.destroy).toHaveBeenCalledTimes(1);
    expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
    expect(anniversaryNotificationScheduler.stop).toHaveBeenCalledTimes(1);
    expect(db.destroy).toHaveBeenCalledTimes(1);
  });

  it("Cleans up only the available resources", async () => {
    await cleanupStartupResources(undefined, undefined, undefined, server, db, logger);

    expect(callOrder).toEqual(["server", "database"]);
    expect(server.close).toHaveBeenCalledTimes(1);
    expect(db.destroy).toHaveBeenCalledTimes(1);
  });

  it("Continues cleanup when client destruction fails", async () => {
    vi.mocked(client.destroy).mockImplementation(async () => {
      callOrder.push("client");
      return Promise.reject(new Error("Test error"));
    });

    await cleanupStartupResources(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      db,
      logger
    );

    expect(callOrder).toEqual([
      "anniversaryNotificationScheduler",
      "anniversaryNotificationService",
      "client",
      "server",
      "database",
    ]);
    expect(server.close).toHaveBeenCalledTimes(1);
    expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
    expect(anniversaryNotificationScheduler.stop).toHaveBeenCalledTimes(1);
    expect(db.destroy).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalledWith(
      "Failed to destroy the Discord client:",
      "Error: Test error"
    );
  });

  it("Continues cleanup when stopping the anniversary notification service fails", async () => {
    vi.mocked(anniversaryNotificationService.stop).mockImplementation(() => {
      callOrder.push("anniversaryNotificationService");
      throw new Error("Test error");
    });

    await cleanupStartupResources(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      db,
      logger
    );

    expect(callOrder).toEqual([
      "anniversaryNotificationScheduler",
      "anniversaryNotificationService",
      "client",
      "server",
      "database",
    ]);
    expect(client.destroy).toHaveBeenCalledTimes(1);
    expect(server.close).toHaveBeenCalledTimes(1);
    expect(anniversaryNotificationScheduler.stop).toHaveBeenCalledTimes(1);
    expect(db.destroy).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalledWith(
      "Failed to stop the anniversary notification service:",
      "Error: Test error"
    );
  });

  it("Continues cleanup when stopping the anniversary notification scheduler fails", async () => {
    vi.mocked(anniversaryNotificationScheduler.stop).mockImplementation(() => {
      callOrder.push("anniversaryNotificationScheduler");
      throw new Error("Test error");
    });

    await cleanupStartupResources(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      db,
      logger
    );

    expect(callOrder).toEqual([
      "anniversaryNotificationScheduler",
      "anniversaryNotificationService",
      "client",
      "server",
      "database",
    ]);
    expect(client.destroy).toHaveBeenCalledTimes(1);
    expect(server.close).toHaveBeenCalledTimes(1);
    expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
    expect(db.destroy).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalledWith(
      "Failed to stop the anniversary notification scheduler:",
      "Error: Test error"
    );
  });

  it("Continues cleanup when closing the HTTP server fails", async () => {
    vi.mocked(server.close).mockImplementation((callback) => {
      callOrder.push("server");

      callback?.(new Error("Test error"));

      return server;
    });

    await cleanupStartupResources(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      db,
      logger
    );

    expect(callOrder).toEqual([
      "anniversaryNotificationScheduler",
      "anniversaryNotificationService",
      "client",
      "server",
      "database",
    ]);
    expect(client.destroy).toHaveBeenCalledTimes(1);
    expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
    expect(anniversaryNotificationScheduler.stop).toHaveBeenCalledTimes(1);
    expect(db.destroy).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalledWith("Failed to close HTTP server:", "Error: Test error");
  });

  it("Continues cleanup when closing the database fails", async () => {
    vi.mocked(db.destroy).mockImplementation(async () => {
      callOrder.push("database");
      return Promise.reject(new Error("Test error"));
    });

    await cleanupStartupResources(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      db,
      logger
    );

    expect(callOrder).toEqual([
      "anniversaryNotificationScheduler",
      "anniversaryNotificationService",
      "client",
      "server",
      "database",
    ]);
    expect(client.destroy).toHaveBeenCalledTimes(1);
    expect(server.close).toHaveBeenCalledTimes(1);
    expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
    expect(anniversaryNotificationScheduler.stop).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalledWith("Failed to close database:", "Error: Test error");
  });
});
