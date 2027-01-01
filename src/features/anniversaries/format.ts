import type { Anniversary } from "../anniversary/anniversary/model.js";
import { getAnniversaryColor } from "../anniversary/anniversary-notification/message/color.js";
import type { AnniversariesViewModel } from "./types.js";

const PAGE_SIZE = 5;

export function formatAnniversaries(
  anniversaries: Anniversary[],
  page: number
): AnniversariesViewModel {
  const totalPages = Math.ceil(anniversaries.length / PAGE_SIZE);
  const currentPage = totalPages === 0 ? 0 : Math.min(Math.max(page, 1), totalPages);

  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const pageItems = anniversaries.slice(startIndex, startIndex + PAGE_SIZE);

  const items = pageItems.map((anniversary) => ({
    name: anniversary.name,
    date: `${anniversary.date.month}月${anniversary.date.day}日`,
    description: anniversary.description,
    color: getAnniversaryColor(anniversary.date),
  }));

  return {
    title: `🗓️ 記念日一覧`,
    items,
    totalPages,
    currentPage,
  };
}
