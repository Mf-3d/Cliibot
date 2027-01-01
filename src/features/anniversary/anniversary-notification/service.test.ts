import type { Logger } from "@mf-3d/logger";
import type { Client } from "discord.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  botMemberMock,
  channelMock,
  clientMock,
  guildMock,
} from "../../../../tests/mocks/discord.js";
import type { Anniversary } from "../anniversary/model.js";
import type { AnniversaryRepository } from "../anniversary/repository.js";
import type { AnniversaryNotificationLogRepository } from "../anniversary-notification-log/repository.js";
import { AnniversaryNotificationService } from "./service.js";

describe("AnniversaryNotificationService", () => {
  let service: AnniversaryNotificationService;
  const anniversaryRepository = {
    findByDate: vi.fn(),
  };
  const notificationLogRepository = {
    findByAnniversaryIdAndYear: vi.fn(),
    create: vi.fn(),
    incrementAttemptCount: vi.fn(),
    updateStatus: vi.fn(),
  };
  let logger: Logger;

  beforeEach(() => {
    logger = {
      error: vi.fn(),
    } as unknown as Logger;

    service = new AnniversaryNotificationService(
      clientMock as unknown as Client,
      anniversaryRepository as unknown as AnniversaryRepository,
      notificationLogRepository as unknown as AnniversaryNotificationLogRepository,
      logger
    );

    clientMock.guilds.fetch.mockResolvedValue(guildMock);
    guildMock.channels.fetch.mockResolvedValue(channelMock);
    guildMock.members.fetch.mockResolvedValue(botMemberMock);

    channelMock.permissionsFor.mockReturnValue({
      has: vi.fn().mockReturnValue(true),
    });

    channelMock.isSendable.mockReturnValue(true);
    channelMock.send.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  describe("notify()", () => {
    it("Finds anniversaries using the current date in Japan", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-01T15:30:00.000Z"));

      anniversaryRepository.findByDate.mockReturnValue([]);

      await service.notify();

      expect(anniversaryRepository.findByDate).toHaveBeenCalledWith(12, 2);
    });

    it("Processes multiple anniversaries", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-01T15:30:00.000Z"));

      const anniversaries: Anniversary[] = [
        {
          id: "anniversary-1",
          name: "Test Anniversary 1",
          date: { month: 12, day: 2 },
          guildId: "guild-1",
          channelId: "channel-1",
        },
        {
          id: "anniversary-2",
          name: "Test Anniversary 2",
          date: { month: 12, day: 2 },
          guildId: "guild-1",
          channelId: "channel-2",
        },
      ];
      anniversaryRepository.findByDate.mockReturnValue(anniversaries);
      notificationLogRepository.findByAnniversaryIdAndYear.mockResolvedValue(null);

      await service.notify();

      expect(anniversaryRepository.findByDate).toHaveBeenCalledWith(12, 2);

      expect(notificationLogRepository.findByAnniversaryIdAndYear).toHaveBeenCalledTimes(2);
      expect(notificationLogRepository.findByAnniversaryIdAndYear).toHaveBeenNthCalledWith(
        1,
        "anniversary-1",
        2026
      );
      expect(notificationLogRepository.findByAnniversaryIdAndYear).toHaveBeenNthCalledWith(
        2,
        "anniversary-2",
        2026
      );
    });

    it("Skips anniversaries that have already been sent", async () => {
      const anniversaries: Anniversary[] = [
        {
          id: "anniversary-1",
          name: "Test Anniversary 1",
          date: { month: 12, day: 2 },
          guildId: "guild-1",
          channelId: "channel-1",
        },
        {
          id: "anniversary-2",
          name: "Test Anniversary 2",
          date: { month: 12, day: 2 },
          guildId: "guild-1",
          channelId: "channel-2",
        },
      ];

      anniversaryRepository.findByDate.mockReturnValueOnce(anniversaries);
      notificationLogRepository.findByAnniversaryIdAndYear
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          anniversaryId: "anniversary-2",
          year: 2026,
          attemptCount: 1,
          status: "sent",
        });

      await service.notify();

      expect(channelMock.send).toHaveBeenCalledTimes(1);
    });

    it("Skips anniversaries that have reached the maximum number of attempts", async () => {
      const anniversaries: Anniversary[] = [
        {
          id: "anniversary-1",
          name: "Test Anniversary 1",
          date: { month: 12, day: 2 },
          guildId: "guild-1",
          channelId: "channel-1",
        },
        {
          id: "anniversary-2",
          name: "Test Anniversary 2",
          date: { month: 12, day: 2 },
          guildId: "guild-1",
          channelId: "channel-2",
        },
      ];

      anniversaryRepository.findByDate.mockReturnValueOnce(anniversaries);
      notificationLogRepository.findByAnniversaryIdAndYear
        .mockResolvedValueOnce({
          anniversaryId: "anniversary-1",
          year: 2026,
          attemptCount: 3,
          status: "failed",
        })
        .mockResolvedValueOnce({
          anniversaryId: "anniversary-2",
          year: 2026,
          attemptCount: 3,
          status: "pending",
        });

      await service.notify();

      expect(notificationLogRepository.incrementAttemptCount).not.toHaveBeenCalled();
      expect(notificationLogRepository.updateStatus).not.toHaveBeenCalled();
      expect(channelMock.send).toHaveBeenCalledTimes(0);
    });

    it("Schedules a retry when sending a notification fails", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-01T15:30:00.000Z"));

      const anniversaries: Anniversary[] = [
        {
          id: "anniversary-1",
          name: "Test Anniversary 1",
          date: { month: 12, day: 2 },
          guildId: "guild-1",
          channelId: "channel-1",
        },
      ];

      channelMock.send.mockRejectedValueOnce(new Error("Send failed"));
      anniversaryRepository.findByDate.mockReturnValueOnce(anniversaries);
      notificationLogRepository.findByAnniversaryIdAndYear.mockResolvedValueOnce(null);

      await service.notify();

      expect(channelMock.send).toHaveBeenCalledTimes(1);
      expect(notificationLogRepository.incrementAttemptCount).toHaveBeenCalledWith(
        "anniversary-1",
        2026
      );
      expect(notificationLogRepository.updateStatus).toHaveBeenCalledWith(
        "anniversary-1",
        2026,
        "failed"
      );
      expect(logger.error).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(1);
    });

    it("Retries sending a notification after the retry interval", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-01T15:30:00.000Z"));

      const anniversaries: Anniversary[] = [
        {
          id: "anniversary-1",
          name: "Test Anniversary 1",
          date: { month: 12, day: 2 },
          guildId: "guild-1",
          channelId: "channel-1",
        },
      ];

      anniversaryRepository.findByDate.mockReturnValueOnce(anniversaries);
      notificationLogRepository.findByAnniversaryIdAndYear.mockResolvedValue({
        anniversaryId: "anniversary-1",
        year: 2026,
        attemptCount: 1,
        status: "failed",
      });
      channelMock.send
        .mockRejectedValueOnce(new Error("Send failed"))
        .mockResolvedValueOnce(undefined);

      await service.notify();

      expect(channelMock.send).toHaveBeenCalledTimes(1);
      expect(notificationLogRepository.incrementAttemptCount).toHaveBeenCalledWith(
        "anniversary-1",
        2026
      );
      expect(notificationLogRepository.updateStatus).toHaveBeenCalledWith(
        "anniversary-1",
        2026,
        "failed"
      );
      expect(vi.getTimerCount()).toBe(1);

      await vi.advanceTimersByTimeAsync(5 * 60 * 1000);

      expect(channelMock.send).toHaveBeenCalledTimes(2);
      expect(notificationLogRepository.incrementAttemptCount).toHaveBeenCalledTimes(2);
      expect(notificationLogRepository.updateStatus).toHaveBeenCalledWith(
        "anniversary-1",
        2026,
        "sent"
      );
      expect(vi.getTimerCount()).toBe(0);
    });

    it("Does not schedule another retry after the maximum number of attempts", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-01T15:30:00.000Z"));

      const anniversaries: Anniversary[] = [
        {
          id: "anniversary-1",
          name: "Test Anniversary 1",
          date: { month: 12, day: 2 },
          guildId: "guild-1",
          channelId: "channel-1",
        },
      ];

      channelMock.send.mockRejectedValueOnce(new Error("Send failed"));
      anniversaryRepository.findByDate.mockReturnValueOnce(anniversaries);
      notificationLogRepository.findByAnniversaryIdAndYear.mockResolvedValue({
        anniversaryId: "anniversary-1",
        year: 2026,
        attemptCount: 2,
        status: "failed",
      });

      await service.notify();

      expect(channelMock.send).toHaveBeenCalledTimes(1);
      expect(notificationLogRepository.incrementAttemptCount).toHaveBeenCalledWith(
        "anniversary-1",
        2026
      );
      expect(notificationLogRepository.updateStatus).toHaveBeenCalledWith(
        "anniversary-1",
        2026,
        "failed"
      );
      expect(notificationLogRepository.updateStatus).toHaveBeenCalledTimes(1);
      expect(notificationLogRepository.incrementAttemptCount).toHaveBeenCalledTimes(1);
      expect(logger.error).toHaveBeenCalledTimes(1);
      expect(vi.getTimerCount()).toBe(0);
    });
  });

  describe("stop()", () => {
    it("Stops and clears all retry timers", async () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-01T15:30:00.000Z"));

      const anniversaries: Anniversary[] = [
        {
          id: "anniversary-1",
          name: "Test Anniversary 1",
          date: { month: 12, day: 2 },
          guildId: "guild-1",
          channelId: "channel-1",
        },
        {
          id: "anniversary-2",
          name: "Test Anniversary 2",
          date: { month: 12, day: 2 },
          guildId: "guild-1",
          channelId: "channel-2",
        },
      ];
      channelMock.send.mockRejectedValue(new Error("Send failed"));
      anniversaryRepository.findByDate.mockReturnValue(anniversaries);
      notificationLogRepository.findByAnniversaryIdAndYear.mockResolvedValue(null);

      await service.notify();

      expect(vi.getTimerCount()).toBe(2);

      service.stop();

      expect(vi.getTimerCount()).toBe(0);
    });
  });
});
