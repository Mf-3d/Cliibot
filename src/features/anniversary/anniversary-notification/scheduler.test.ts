import type { ScheduledTask } from "node-cron";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AnniversaryNotificationScheduler } from "./scheduler.js";
import type { AnniversaryNotificationService } from "./service.js";

const { scheduleMock } = vi.hoisted(() => ({
  scheduleMock: vi.fn(),
}));

const task = {
  stop: vi.fn(),
};

vi.mock("node-cron", () => ({
  default: {
    schedule: scheduleMock,
  },
}));

describe("AnniversaryNotificationScheduler", () => {
  let scheduler: AnniversaryNotificationScheduler;
  let anniversaryNotificationService: AnniversaryNotificationService;

  beforeEach(() => {
    anniversaryNotificationService = {
      notify: vi.fn(),
    } as unknown as AnniversaryNotificationService;

    scheduler = new AnniversaryNotificationScheduler(anniversaryNotificationService);

    scheduleMock.mockReturnValue(task as unknown as ScheduledTask);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe("start()", () => {
    // nodeCronが呼び出されたことを確認する
    it("Schedules anniversary notifications", () => {
      scheduler.start();

      expect(scheduleMock).toHaveBeenCalledWith("0 7 * * *", expect.any(Function), {
        timezone: "Asia/Tokyo",
      });
    });

    it("Calls the notification service when the scheduled callback executes", async () => {
      scheduler.start();

      const callback = scheduleMock.mock.calls[0]![1];

      await callback();

      expect(anniversaryNotificationService.notify).toHaveBeenCalledTimes(1);
    });

    it("Prevents duplicate schedule entries", () => {
      scheduler.start();
      scheduler.start();

      expect(scheduleMock).toHaveBeenCalledTimes(1);
    });
  });

  describe("stop()", () => {
    it("Stops the scheduled task", () => {
      scheduler.start();
      scheduler.stop();

      expect(task.stop).toHaveBeenCalledTimes(1);
    });
  });

  it("Schedules again after stopping", () => {
    scheduler.start();
    scheduler.stop();
    scheduler.start();

    expect(scheduleMock).toHaveBeenCalledTimes(2);
  });
});
