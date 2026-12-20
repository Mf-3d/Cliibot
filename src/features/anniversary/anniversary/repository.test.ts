import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AnniversaryRepository } from "./repository.js";
import type { Logger } from "@mf-3d/logger";

describe("AnniversaryRepository", () => {
  const logger = {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  } as unknown as Logger;

  describe("create()", () => {
    it("Creates an anniversary repository", async () => {
      const configDirectory = path.resolve(process.cwd(), "tests/fixtures/anniversaries");
      const repository = await AnniversaryRepository.create({
        logger,
        configDirectory,
      });

      expect(repository.findAll()).toEqual([
        {
          id: "test1",
          name: "テスト１",
          date: {
            month: 2,
            day: 7,
          },
          description: "テストな記念日。",
          guildId: "123456789012345678",
          channelId: "987654321098765432",
        },
        {
          id: "test2",
          name: "テスト２",
          date: {
            month: 2,
            day: 8,
          },
          description: undefined,
          guildId: "123456789012345678",
          channelId: "987654321098765432",
        },
        {
          id: "test3",
          name: "テスト３",
          date: {
            month: 2,
            day: 8,
          },
          description: undefined,
          guildId: "123456789012345678",
          channelId: "987654321098765432",
        },
      ]);
    });

    it("Throw an error if the configuration file does not exist", async () => {
      const configDirectory = path.resolve(process.cwd(), "tests/fixtures/not-found");

      await expect(
        AnniversaryRepository.create({
          logger,
          configDirectory,
        })
      ).rejects.toThrow();
    });

    it("Throws an error when the syntax is incorrect", async () => {
      const configDirectory = path.resolve(process.cwd(), "tests/fixtures/anniversaries-invalid");

      await expect(
        AnniversaryRepository.create({
          logger,
          configDirectory,
        })
      ).rejects.toThrow("anniversaries.yml");
    });

    it("Throws an error when the configuration does not match the schema", async () => {
      const configDirectory = path.resolve(
        process.cwd(),
        "tests/fixtures/anniversaries-invalid-schema"
      );

      try {
        await AnniversaryRepository.create({
          logger,
          configDirectory,
        });
      } catch (error) {
        expect(error).toBeInstanceOf(Error);

        if (error instanceof Error) {
          expect(error.message).toContain("anniversaries.yml");
          expect(error.message).toContain("must have required property");
        }
      }

      await expect(
        AnniversaryRepository.create({
          logger,
          configDirectory,
        })
      ).rejects.toThrow();
    });

    it("Creates an anniversary repository from multiple configuration files", async () => {
      const configDirectory = path.resolve(process.cwd(), "tests/fixtures/anniversaries-multiple");

      const repository = await AnniversaryRepository.create({
        logger,
        configDirectory,
      });

      const result = repository.findAll();

      expect(result).toHaveLength(2);
      expect(result.map(({ id }) => id)).toEqual(["test1", "test2"]);
    });

    it("Loads anniversary configurations from nested directories", async () => {
      const configDirectory = path.resolve(process.cwd(), "tests/fixtures/anniversaries-nested");

      const repository = await AnniversaryRepository.create({
        logger,
        configDirectory,
      });

      const anniversaries = repository.findAll();

      expect(anniversaries).toHaveLength(2);
      expect(anniversaries.map(({ id }) => id)).toEqual(["test1", "test2"]);
    });

    it("Ignores files with extensions other than .yml", async () => {
      const configDirectory = path.resolve(process.cwd(), "tests/fixtures/anniversaries-non-yml");

      const repository = await AnniversaryRepository.create({
        logger,
        configDirectory,
      });

      const anniversaries = repository.findAll();

      expect(anniversaries).toHaveLength(1);
      expect(anniversaries.map(({ id }) => id)).toEqual(["test1"]);
    });

    it("Creates an empty repository when no configuration files are found", async () => {
      const configDirectory = path.resolve(process.cwd(), "tests/fixtures/anniversaries-no-files");

      await AnniversaryRepository.create({
        logger,
        configDirectory,
      });

      expect(logger.warn).toHaveBeenCalledWith("No anniversary configuration files found.");
    });

    it("Throws an error when duplicate IDs exist across configuration files", async () => {
      const configDirectory = path.resolve(process.cwd(), "tests/fixtures/anniversaries-duplicate");

      await expect(
        AnniversaryRepository.create({
          logger,
          configDirectory,
        })
      ).rejects.toThrow("Duplicate anniversary IDs found.");
    });
  });

  describe("findByDate()", () => {
    let repository: AnniversaryRepository;

    beforeEach(async () => {
      const configDirectory = path.resolve(process.cwd(), "tests/fixtures/anniversaries");
      repository = await AnniversaryRepository.create({
        logger,
        configDirectory,
      });
    });

    it("Returns the anniversary that matches the specified date.", async () => {
      expect(repository.findByDate(2, 7)).toHaveLength(1);
      expect(repository.findByDate(2, 7)).toEqual([
        {
          id: "test1",
          name: "テスト１",
          date: {
            month: 2,
            day: 7,
          },
          description: "テストな記念日。",
          guildId: "123456789012345678",
          channelId: "987654321098765432",
        },
      ]);
    });

    it("Returns all anniversaries with the same date", () => {
      expect(repository.findByDate(2, 8)).toHaveLength(2);
      expect(repository.findByDate(2, 8)).toEqual([
        {
          id: "test2",
          name: "テスト２",
          date: {
            month: 2,
            day: 8,
          },
          guildId: "123456789012345678",
          channelId: "987654321098765432",
        },
        {
          id: "test3",
          name: "テスト３",
          date: {
            month: 2,
            day: 8,
          },
          guildId: "123456789012345678",
          channelId: "987654321098765432",
        },
      ]);
    });

    it("Returns an empty array if there are no matching anniversaries", () => {
      expect(repository.findByDate(12, 31)).toEqual([]);
    });
  });
});
