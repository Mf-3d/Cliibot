import fs from "node:fs/promises";
import path from "node:path";
import type { Logger } from "@mf-3d/logger";
import type { AnySchema, ValidateFunction } from "ajv";
import { Ajv2020 } from "ajv/dist/2020.js";
import yaml from "yaml";
import type { Anniversary } from "./model.js";

export type AnniversaryConfig = {
  id: string;
  name: string;
  description?: string;
  date: {
    month: number;
    day: number;
  };
  "guild-id": string;
  "channel-id": string;
};

export type AnniversaryConfigFile = {
  anniversaries: AnniversaryConfig[];
};

type AnniversaryRepositoryOptions = {
  logger: Logger;
  configDirectory?: string;
};

async function findYamlFiles(directory: string): Promise<string[]> {
  const entries = await fs.readdir(directory, {
    withFileTypes: true,
  });

  const files: string[] = [];

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...(await findYamlFiles(entryPath)));
    } else if (entry.isFile() && path.extname(entry.name) === ".yml") {
      files.push(entryPath);
    }
  }

  return files.sort();
}

export class AnniversaryRepository {
  private constructor(private readonly anniversaries: Anniversary[]) {}

  findAll(): readonly Anniversary[] {
    return this.anniversaries;
  }

  findByDate(month: number, day: number): readonly Anniversary[] {
    return this.anniversaries.filter(
      (anniversary) => anniversary.date.month === month && anniversary.date.day === day
    );
  }

  static async create({
    logger,
    configDirectory = path.resolve(process.cwd(), "data/anniversaries"),
  }: AnniversaryRepositoryOptions): Promise<AnniversaryRepository> {
    const schemaPath = path.resolve(process.cwd(), "schemas/anniversaries.schema.json");

    const schemaText = await fs.readFile(schemaPath, "utf8");
    const parsedSchema: unknown = JSON.parse(schemaText);
    const schema = parsedSchema as AnySchema;

    const ajv = new Ajv2020();
    const validate: ValidateFunction<AnniversaryConfigFile> =
      ajv.compile<AnniversaryConfigFile>(schema);

    const configFiles = await findYamlFiles(configDirectory);

    if (configFiles.length === 0) {
      logger.warn("No anniversary configuration files found.");
    }

    const parsedConfigs = await Promise.all(
      configFiles.map(async (file) => {
        const configText = await fs.readFile(file, "utf8");
        let parsedConfig: unknown;

        try {
          parsedConfig = yaml.parse(configText);
        } catch (error) {
          throw new Error(`Failed to parse anniversary configuration: ${file}`, {
            cause: error,
          });
        }

        if (!validate(parsedConfig)) {
          const errors = validate.errors;

          throw new Error(`Invalid anniversary configuration: ${file}\n${ajv.errorsText(errors)}`);
        }

        return parsedConfig;
      })
    );

    const anniversaries: Anniversary[] = parsedConfigs.flatMap((config) =>
      config.anniversaries.map((anniversary) => this.toAnniversary(anniversary))
    );
    const ids = anniversaries.map(({ id }) => id);

    if (new Set(ids).size !== ids.length) {
      throw new Error("Duplicate anniversary IDs found.");
    }

    return new AnniversaryRepository(anniversaries);
  }

  private static toAnniversary(config: AnniversaryConfig): Anniversary {
    return {
      id: config.id,
      name: config.name,
      description: config.description,
      date: config.date,
      guildId: config["guild-id"],
      channelId: config["channel-id"],
    };
  }
}
