import type { Logger } from "@mf-3d/logger";

export function registerCrashHandler(logger: Logger) {
  logger.info("Registering the crash handler...");

  process.on("unhandledRejection", (reason) => {
    logger.error("[Unhandled Rejection]", typeof reason === "string" ? reason : String(reason));
  });

  process.on("uncaughtException", (error) => {
    logger.error(`[Uncaught Exception] ${error}`);
  });

  logger.info("Registered the crash handler.");
}
