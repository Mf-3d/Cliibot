import { buildAnniversariesComponents } from "./components.js";
import { formatAnniversaries } from "./format.js";
import type { AnniversariesUseCase } from "./usecase.js";

export function buildAnniversariesResponse(
  useCase: AnniversariesUseCase,
  guildId: string,
  page: number
) {
  const anniversaries = useCase.getAnniversaries(guildId);
  const viewModel = formatAnniversaries(anniversaries, page);

  return buildAnniversariesComponents(viewModel);
}
