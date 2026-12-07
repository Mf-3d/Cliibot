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
      logger.info("Anniversary notification scheduler stopped.");
    } catch (error) {
      logger.error("Failed to stop anniversary notification scheduler:", String(error));
      hasShutdownError = true;
    }

    try {
      anniversaryNotificationService.stop();
      logger.info("Anniversary notification service stopped.");
    } catch (error) {
      logger.error("Failed to stop anniversary notification service:", String(error));
      hasShutdownError = true;
    }

    try {
      await client.destroy();
      logger.info("Discord client destroyed.");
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

          logger.info("HTTP server closed.");
          resolve();
        });
      });
    } catch (error) {
      logger.error("Failed to close HTTP server:", String(error));
      hasShutdownError = true;
    }

    try {
      await databaseConnection.destroy();
      logger.info("Database connection destroyed.");
    } catch (error) {
      logger.error("Failed to close database:", String(error));
      hasShutdownError = true;
    }

    process.exitCode = hasShutdownError ? 1 : 0;
    logger.info("Application shutdown complete.");
  }
}
