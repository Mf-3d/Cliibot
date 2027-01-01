export type AnniversariesViewModel = {
  title: string;
  items: {
    name: string;
    date: string;
    description?: string;
    color: [number, number, number];
  }[];
  currentPage: number;
  totalPages: number;
};
