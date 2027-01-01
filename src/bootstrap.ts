import type { Server } from "node:http";
import { Logger } from "@mf-3d/logger";
import type { Client } from "discord.js";
import type { Kysely } from "kysely";

import { appConfig } from "./infrastructure/config/appConfig.js";
import { createEnvConfig, type EnvConfig } from "./infrastructure/config/envConfig.js";
import {
  createDatabase,
  type DatabaseConnection,
} from "./infrastructure/database/createDatabase.js";
import { createMigrator, migrateDatabase } from "./infrastructure/database/migrateDatabase.js";
import type { Database } from "./infrastructure/database/schema.js";
import type { ButtonHandler } from "@/commands/ButtonHandler.js";
import type { Command } from "@/commands/Command.js";

import { registerClientReadyEvent } from "@/events/clientReady.js";
import { registerGuildCreateEvent } from "@/events/guildCreate.js";
import { registerInteractionEvent } from "@/events/interactionCreate.js";
import { registerMessageCreateEvent } from "@/events/messageCreate.js";

import { AboutCommand } from "@/features/about/command.js";
import { AboutUseCase } from "@/features/about/usecase.js";
import { AnniversariesButtonHandler } from "@/features/anniversaries/button-handler.js";
import { AnniversariesCommand } from "@/features/anniversaries/command.js";
import { AnniversariesUseCase } from "@/features/anniversaries/usecase.js";
import { AnniversaryRepository } from "@/features/anniversary/anniversary/repository.js";
import { AnniversaryNotificationScheduler } from "@/features/anniversary/anniversary-notification/scheduler.js";
import { AnniversaryNotificationService } from "@/features/anniversary/anniversary-notification/service.js";
import { AnniversaryNotificationLogRepository } from "@/features/anniversary/anniversary-notification-log/repository.js";
import { GuildOnboardingService } from "@/features/guildOnboarding/service.js";
import { GuildOnBoardingUseCase } from "@/features/guildOnboarding/usecase.js";
import { PingCommand } from "@/features/ping/command.js";
import { PingUseCase } from "@/features/ping/usecase.js";
import { registerCrashHandler } from "@/infrastructure/crash-handler.js";
import { createClient } from "@/infrastructure/discord/client.js";
import { createServer } from "@/infrastructure/server.js";
import { registerShutdownHandler } from "@/infrastructure/shutdown-handler.js";
import { cleanupStartupResources } from "@/infrastructure/startup-cleanup.js";

export async function bootstrap() {
  // ロガーを生成
  const logger = new Logger();
  logger.setLogLevel("info");

  const startTime = new Date();

  const envConfig = createEnvConfig();

  logger.info(`Bot setup started at ${startTime.toLocaleString()}`);

  registerCrashHandler(logger);

  let databaseConnection: DatabaseConnection | undefined;
  let client: Client | undefined;
  let anniversaryNotificationService: AnniversaryNotificationService | undefined;
  let anniversaryNotificationScheduler: AnniversaryNotificationScheduler | undefined;
  let server: Server | undefined;

  try {
    databaseConnection = await setupDatabase(envConfig.databaseUrl, envConfig.env, logger);
    const botResources = await setupBot(logger, envConfig, startTime, databaseConnection.db);

    client = botResources.client;
    anniversaryNotificationService = botResources.anniversaryNotificationService;
    anniversaryNotificationScheduler = botResources.anniversaryNotificationScheduler;

    server = await setupServer(logger, envConfig);

    registerShutdownHandler(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      databaseConnection,
      logger
    );

    logger.info("Application startup complete.");
  } catch (error) {
    logger.error("Bot setup failed:", String(error));

    await cleanupStartupResources(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      server,
      databaseConnection,
      logger
    );

    process.exitCode = 1;
  }
}

async function setupBot(
  logger: Logger,
  envConfig: EnvConfig,
  startTime: Date,
  database: Kysely<Database>
): Promise<{
  client: Client;
  anniversaryNotificationService: AnniversaryNotificationService;
  anniversaryNotificationScheduler: AnniversaryNotificationScheduler;
}> {
  logger.info("Setting up the bot...");

  const client = createClient();

  // 記念日通知
  const anniversaryRepository = await AnniversaryRepository.create({
    logger,
  });
  const anniversaryNotificationLogRepository = new AnniversaryNotificationLogRepository(database);
  const anniversaryNotificationService = new AnniversaryNotificationService(
    client,
    anniversaryRepository,
    anniversaryNotificationLogRepository,
    logger
  );
  const anniversaryNotificationScheduler = new AnniversaryNotificationScheduler(
    anniversaryNotificationService
  );

  // コマンド
  const aboutUseCase = new AboutUseCase(
    client,
    appConfig.bot.name,
    appConfig.links,
    envConfig.env === "development",
    startTime
  );
  const aboutCommand = new AboutCommand(aboutUseCase, logger);

  const pingUseCase = new PingUseCase();
  const pingCommand = new PingCommand(client, pingUseCase, logger);

  const anniversariesUseCase = new AnniversariesUseCase(anniversaryRepository);
  const anniversariesCommand = new AnniversariesCommand(anniversariesUseCase, logger);
  const anniversariesButtonHandler = new AnniversariesButtonHandler(anniversariesUseCase, logger);

  const commands: Command[] = [aboutCommand, pingCommand, anniversariesCommand];
  const buttonHandlers: ButtonHandler[] = [anniversariesButtonHandler];

  const guildOnboardingService = new GuildOnboardingService(logger);
  const guildOnBoardingUseCase = new GuildOnBoardingUseCase(guildOnboardingService);

  const clientReadyPromise = registerClientReadyEvent(
    client,
    logger,
    commands,
    envConfig.bot.token,
    envConfig.env === "development",
    envConfig.bot.clientId,
    envConfig.bot.devGuildId,
    async () => {
      await anniversaryNotificationService.notify();
      anniversaryNotificationScheduler.start();
    }
  );
  registerInteractionEvent(client, logger, commands, buttonHandlers);
  registerMessageCreateEvent(client, logger);
  registerGuildCreateEvent(guildOnBoardingUseCase, client, logger);

  try {
    await client.login(envConfig.bot.token);
    logger.info("The bot has logged in successfully.");

    await clientReadyPromise;
  } catch (error) {
    await cleanupStartupResources(
      client,
      anniversaryNotificationService,
      anniversaryNotificationScheduler,
      undefined,
      undefined,
      logger
    );

    throw error;
  }

  return {
    client,
    anniversaryNotificationService,
    anniversaryNotificationScheduler,
  };
}

async function setupServer(logger: Logger, envConfig: EnvConfig): Promise<Server> {
  logger.info("Setting up the server...");

  const server = await createServer(envConfig.serverPort, logger);

  return server;
}

async function setupDatabase(
  connectionString: string,
  environment: "development" | "production",
  logger: Logger
): Promise<DatabaseConnection> {
  logger.info("Setting up the database...");

  const database = await createDatabase({ connectionString, environment });
  const migrator = createMigrator(database.db);

  try {
    await migrateDatabase(migrator, logger);

    logger.info("The database setup is complete.");
    return database;
  } catch (error) {
    logger.error("Database migration failed:", String(error));

    try {
      await database.destroy();
    } catch (cleanupError) {
      logger.error("Failed to close database connection:", String(cleanupError));
    }

    throw error;
  }
}
