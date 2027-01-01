import type { Anniversary } from "@/features/anniversary/anniversary/model.js";
import type { AnniversaryRepository } from "@/features/anniversary/anniversary/repository.js";

export class AnniversariesUseCase {
  constructor(private readonly anniversaryRepository: AnniversaryRepository) {}

  getAnniversaries(guildId: string): Anniversary[] {
    return [...this.anniversaryRepository.findAll()]
      .filter((anniversary) => anniversary.guildId === guildId)
      .sort((a, b) => {
        const monthDifference = a.date.month - b.date.month;

        return monthDifference !== 0 ? monthDifference : a.date.day - b.date.day;
      });
  }
}
