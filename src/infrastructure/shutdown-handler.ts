import type { Server } from "node:http";
import type { Logger } from "@mf-3d/logger";
import type { Client } from "discord.js";

import type { AnniversaryNotificationScheduler } from "@/features/anniversary/anniversary-notification/scheduler.js";
import type { AnniversaryNotificationService } from "@/features/anniversary/anniversary-notification/service.js";
import type { DatabaseConnection } from "@/infrastructure/database/createDatabase.js";

export function registerShutdownHandler(
  client: Client,
  anniversaryNotificationService: AnniversaryNotificationService,
  anniversaryNotificationScheduler: AnniversaryNotificationScheduler,
  server: Server,
  databaseConnection: DatabaseConnection,
  logger: Logger
) {
  process.once("SIGINT", () => void shutdown("SIGINT"));
  process.once("SIGTERM", () => void shutdown("SIGTERM"));

  let isShuttingDown = false;
  let hasShutdownError = false;

  async function shutdown(signal: NodeJS.Signals) {
    if (isShuttingDown) return;

    isShuttingDown = true;

    logger.info(`Received ${signal}. Shutting down...`);

    try {
      anniversaryNotificationScheduler.stop();
    } catch (error) {
      logger.error("Failed to stop the anniversary notification scheduler:", String(error));
      hasShutdownError = true;
    }

    try {
      anniversaryNotificationService.stop();
    } catch (error) {
      logger.error("Failed to stop the anniversary notification service:", String(error));
      hasShutdownError = true;
    }

    try {
      await client.destroy();
    } catch (error) {
      logger.error("Failed to destroy the Discord client:", String(error));
      hasShutdownError = true;
    }

    try {
      await new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        });
      });
    } catch (error) {
      logger.error("Failed to close HTTP server:", String(error));
      hasShutdownError = true;
    }

    try {
      await databaseConnection.destroy();
    } catch (error) {
      logger.error("Failed to close database:", String(error));
      hasShutdownError = true;
    }

    process.exitCode = hasShutdownError ? 1 : 0;
  }
}
