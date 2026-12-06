import type { Server } from "node:http";
import type { Logger } from "@mf-3d/logger";
import type { Client } from "discord.js";

import type { AnniversaryNotificationScheduler } from "@/features/anniversary/anniversary-notification/scheduler.js";
import type { AnniversaryNotificationService } from "@/features/anniversary/anniversary-notification/service.js";
import type { DatabaseConnection } from "@/infrastructure/database/createDatabase.js";

export async function cleanupStartupResources(
  client: Client | undefined,
  anniversaryNotificationService: AnniversaryNotificationService | undefined,
  anniversaryNotificationScheduler: AnniversaryNotificationScheduler | undefined,
  server: Server | undefined,
  databaseConnection: DatabaseConnection | undefined,
  logger: Logger
): Promise<void> {
  if (anniversaryNotificationScheduler) {
    try {
      anniversaryNotificationScheduler.stop();
    } catch (error) {
      logger.error("Failed to stop the anniversary notification scheduler:", String(error));
    }
  }

  if (anniversaryNotificationService) {
    try {
      anniversaryNotificationService.stop();
    } catch (error) {
      logger.error("Failed to stop the anniversary notification service:", String(error));
    }
  }

  if (client) {
    try {
      await client.destroy();
    } catch (error) {
      logger.error("Failed to destroy the Discord client:", String(error));
    }
  }

  if (server) {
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
    }
  }

  if (databaseConnection) {
    try {
      await databaseConnection.destroy();
    } catch (error) {
      logger.error("Failed to close database:", String(error));
    }
  }
}
