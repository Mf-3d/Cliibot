export type AnniversariesViewModel = {
  title: string;
  items: {
    name: string;
    date: string;
    color: [number, number, number];
  }[];
  currentPage: number;
  totalPages: number;
};
