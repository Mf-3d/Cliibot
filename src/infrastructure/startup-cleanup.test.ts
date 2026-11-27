import type { Server } from "node:http";
import type { Logger } from "@mf-3d/logger";
import type { Client } from "discord.js";
import type { Kysely } from "kysely";
import { describe, expect, it, vi } from "vitest";
import type { AnniversaryNotificationService } from "../features/anniversary/anniversary-notification/service";
import type { Database } from "./database/schema";
import { cleanupStartupResources } from "./startup-cleanup";

describe("cleanupStartupResources", () => {
  it("Cleans up startup resources", async () => {
    const callOrder: string[] = [];

    const anniversaryNotificationService = {
      stop: vi.fn(() => {
        callOrder.push("anniversaryNotificationService");
      }),
    } as unknown as AnniversaryNotificationService;

    const client = {
      destroy: vi.fn(() => {
        callOrder.push("client");
      }),
    } as unknown as Client;

    const server = {
      close: vi.fn((callback) => {
        callOrder.push("server");
        callback();
      }),
    } as unknown as Server;

    const db = {
      destroy: vi.fn(() => {
        callOrder.push("database");
      }),
    } as unknown as Kysely<Database>;

    const logger = {
      info: vi.fn(),
      error: vi.fn(),
    } as unknown as Logger;

    await cleanupStartupResources(client, anniversaryNotificationService, server, db, logger);

    expect(callOrder).toEqual(["anniversaryNotificationService", "client", "server", "database"]);
    expect(server.close).toHaveBeenCalledTimes(1);
    expect(client.destroy).toHaveBeenCalledTimes(1);
    expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
    expect(db.destroy).toHaveBeenCalledTimes(1);
  });

  it("Cleans up only the available resources", async () => {
    const callOrder: string[] = [];

    const server = {
      close: vi.fn((callback) => {
        callOrder.push("server");
        callback();
      }),
    } as unknown as Server;

    const db = {
      destroy: vi.fn(() => {
        callOrder.push("database");
      }),
    } as unknown as Kysely<Database>;

    const logger = {
      info: vi.fn(),
      error: vi.fn(),
    } as unknown as Logger;

    await cleanupStartupResources(undefined, undefined, server, db, logger);

    expect(callOrder).toEqual(["server", "database"]);
    expect(server.close).toHaveBeenCalledTimes(1);
    expect(db.destroy).toHaveBeenCalledTimes(1);
  });

  it("Continues cleanup when client destruction fails", async () => {
    const callOrder: string[] = [];

    const anniversaryNotificationService = {
      stop: vi.fn(() => {
        callOrder.push("anniversaryNotificationService");
      }),
    } as unknown as AnniversaryNotificationService;

    const client = {
      destroy: vi.fn(() => {
        callOrder.push("client");
        return Promise.reject(new Error("Test error"));
      }),
    } as unknown as Client;

    const server = {
      close: vi.fn((callback) => {
        callOrder.push("server");
        callback();
      }),
    } as unknown as Server;

    const db = {
      destroy: vi.fn(() => {
        callOrder.push("database");
      }),
    } as unknown as Kysely<Database>;

    const logger = {
      info: vi.fn(),
      error: vi.fn(),
    } as unknown as Logger;

    await cleanupStartupResources(client, anniversaryNotificationService, server, db, logger);

    expect(callOrder).toEqual(["anniversaryNotificationService", "client", "server", "database"]);
    expect(server.close).toHaveBeenCalledTimes(1);
    expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
    expect(db.destroy).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalledWith(
      "Failed to destroy the Discord client:",
      "Error: Test error"
    );
  });

  it("Continues cleanup when stopping the anniversary notification service fails", async () => {
    const callOrder: string[] = [];

    const anniversaryNotificationService = {
      stop: vi.fn(() => {
        callOrder.push("anniversaryNotificationService");
        throw new Error("Test error");
      }),
    } as unknown as AnniversaryNotificationService;

    const client = {
      destroy: vi.fn(() => {
        callOrder.push("client");
      }),
    } as unknown as Client;

    const server = {
      close: vi.fn((callback) => {
        callOrder.push("server");
        callback();
      }),
    } as unknown as Server;

    const db = {
      destroy: vi.fn(() => {
        callOrder.push("database");
      }),
    } as unknown as Kysely<Database>;

    const logger = {
      info: vi.fn(),
      error: vi.fn(),
    } as unknown as Logger;

    await cleanupStartupResources(client, anniversaryNotificationService, server, db, logger);

    expect(callOrder).toEqual(["anniversaryNotificationService", "client", "server", "database"]);
    expect(client.destroy).toHaveBeenCalledTimes(1);
    expect(server.close).toHaveBeenCalledTimes(1);
    expect(db.destroy).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalledWith(
      "Failed to stop the anniversary notification service:",
      "Error: Test error"
    );
  });

  it("Continues cleanup when closing the HTTP server fails", async () => {
    const callOrder: string[] = [];

    const anniversaryNotificationService = {
      stop: vi.fn(() => {
        callOrder.push("anniversaryNotificationService");
      }),
    } as unknown as AnniversaryNotificationService;

    const client = {
      destroy: vi.fn(() => {
        callOrder.push("client");
      }),
    } as unknown as Client;

    const server = {
      close: vi.fn((callback) => {
        callOrder.push("server");
        callback(new Error("Test error"));
      }),
    } as unknown as Server;

    const db = {
      destroy: vi.fn(() => {
        callOrder.push("database");
      }),
    } as unknown as Kysely<Database>;

    const logger = {
      info: vi.fn(),
      error: vi.fn(),
    } as unknown as Logger;

    await cleanupStartupResources(client, anniversaryNotificationService, server, db, logger);

    expect(callOrder).toEqual(["anniversaryNotificationService", "client", "server", "database"]);
    expect(client.destroy).toHaveBeenCalledTimes(1);
    expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
    expect(db.destroy).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalledWith("Failed to close HTTP server:", "Error: Test error");
  });

  it("Continues cleanup when closing the database fails", async () => {
    const callOrder: string[] = [];

    const anniversaryNotificationService = {
      stop: vi.fn(() => {
        callOrder.push("anniversaryNotificationService");
      }),
    } as unknown as AnniversaryNotificationService;

    const client = {
      destroy: vi.fn(() => {
        callOrder.push("client");
      }),
    } as unknown as Client;

    const server = {
      close: vi.fn((callback) => {
        callOrder.push("server");
        callback();
      }),
    } as unknown as Server;

    const db = {
      destroy: vi.fn(() => {
        callOrder.push("database");
        return Promise.reject(new Error("Test error"));
      }),
    } as unknown as Kysely<Database>;

    const logger = {
      info: vi.fn(),
      error: vi.fn(),
    } as unknown as Logger;

    await cleanupStartupResources(client, anniversaryNotificationService, server, db, logger);

    expect(callOrder).toEqual(["anniversaryNotificationService", "client", "server", "database"]);
    expect(client.destroy).toHaveBeenCalledTimes(1);
    expect(server.close).toHaveBeenCalledTimes(1);
    expect(anniversaryNotificationService.stop).toHaveBeenCalledTimes(1);
    expect(logger.error).toHaveBeenCalledWith("Failed to close database:", "Error: Test error");
  });
});
