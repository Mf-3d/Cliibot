import nodeCron, { type ScheduledTask } from "node-cron";
import type { AnniversaryNotificationService } from "./service.js";

export class AnniversaryNotificationScheduler {
  private task: ScheduledTask | undefined;

  constructor(private anniversaryNotificationService: AnniversaryNotificationService) {}

  start(): void {
    if (this.task) return;

    this.task = nodeCron.schedule(
      "0 7 * * *",
      async () => {
        await this.anniversaryNotificationService.notify();
      },
      {
        timezone: "Asia/Tokyo",
      }
    );
  }

  stop(): void {
    void this.task?.stop();
    this.task = undefined;
  }
}
