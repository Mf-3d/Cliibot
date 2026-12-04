import type { Logger } from "@mf-3d/logger";
import { MessageFlags, PermissionFlagsBits, type Client } from "discord.js";
import type { Anniversary } from "../anniversary/model.js";
import type { AnniversaryRepository } from "../anniversary/repository.js";
import type { AnniversaryNotificationLogRepository } from "../anniversary-notification-log/repository.js";
import { buildAnniversaryComponents } from "./message/builder.js";

const RETRY_INTERVAL_MS = 5 * 60 * 1000;
const MAX_ATTEMPTS = 3;

export class AnniversaryNotificationService {
  private retryTimers = new Map<string, NodeJS.Timeout>();
  private processingNotifications = new Set<string>();

  constructor(
    private readonly client: Client,
    private readonly anniversaryRepository: AnniversaryRepository,
    private readonly notificationLogRepository: AnniversaryNotificationLogRepository,
    private readonly logger: Logger
  ) {}

  async notify() {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "numeric",
      day: "numeric",
    });

    const parts = formatter.formatToParts(new Date());

    const year = Number(parts.find((part) => part.type === "year")?.value);
    const month = Number(parts.find((part) => part.type === "month")?.value);
    const day = Number(parts.find((part) => part.type === "day")?.value);

    const anniversaries = this.anniversaryRepository.findByDate(month, day);

    for (const anniversary of anniversaries) {
      await this.processNotification(anniversary, year);
    }
  }

  private async processNotification(anniversary: Anniversary, year: number): Promise<void> {
    const key = `${anniversary.id}:${year}`;

    if (this.processingNotifications.has(key)) {
      return;
    }

    this.processingNotifications.add(key);

    try {
      const foundLog = await this.notificationLogRepository.findByAnniversaryIdAndYear(
        anniversary.id,
        year
      );
      if (foundLog && foundLog.attemptCount >= MAX_ATTEMPTS) {
        return;
      }

      const attemptCount = (foundLog?.attemptCount ?? 0) + 1;

      if (foundLog?.status === "sent") {
        return;
      }

      if (!foundLog) {
        await this.notificationLogRepository.create(anniversary.id, year);
      }

      await this.notificationLogRepository.incrementAttemptCount(anniversary.id, year);

      try {
        await this.sendMessage(anniversary);
      } catch (error) {
        const message = error instanceof Error ? (error.stack ?? error.message) : String(error);

        this.logger.error("Failed to send anniversary notification.", message);

        await this.notificationLogRepository.updateStatus(anniversary.id, year, "failed");

        if (attemptCount < MAX_ATTEMPTS) {
          this.scheduleRetry(anniversary, year);
        }

        return;
      }

      await this.notificationLogRepository.updateStatus(anniversary.id, year, "sent");

      this.clearRetryTimer(`${anniversary.id}:${year}`);
    } finally {
      this.processingNotifications.delete(key);
    }
  }

  private async sendMessage(anniversary: Anniversary): Promise<void> {
    const guild = await this.client.guilds.fetch(anniversary.guildId);
    const channel = await guild.channels.fetch(anniversary.channelId);
    const botMember = await guild.members.fetch(this.client.user!.id);

    if (!channel) {
      throw new Error(`Channel not found: ${anniversary.channelId}`);
    }

    const permissions = channel.permissionsFor(botMember);

    if (!permissions?.has(PermissionFlagsBits.SendMessages)) {
      throw new Error(`Missing send permission: ${anniversary.channelId}`);
    }

    if (!channel.isSendable()) {
      throw new Error(`Channel is not sendable: ${anniversary.channelId}`);
    }

    const components = buildAnniversaryComponents(anniversary);

    await channel.send({
      components: [components],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  private async retryNotification(anniversary: Anniversary, year: number): Promise<void> {
    await this.processNotification(anniversary, year);
  }

  private scheduleRetry(anniversary: Anniversary, year: number): void {
    const key = `${anniversary.id}:${year}`;

    if (this.retryTimers.has(key)) {
      return;
    }

    const timer = setTimeout(async () => {
      this.retryTimers.delete(key);

      void this.retryNotification(anniversary, year).catch((error) => {
        this.logger.error("Failed to retry anniversary notification.", String(error));
      });
    }, RETRY_INTERVAL_MS);

    this.retryTimers.set(key, timer);
  }

  private clearRetryTimer(key: string): void {
    const timer = this.retryTimers.get(key);

    if (timer) {
      clearTimeout(timer);
      this.retryTimers.delete(key);
    }
  }

  public stop(): void {
    for (const timer of this.retryTimers.values()) {
      clearTimeout(timer);
    }

    this.retryTimers.clear();
  }
}
