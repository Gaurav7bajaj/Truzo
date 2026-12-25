export type DealFilter = {
  type?: string;
  locality?: string;
  city?: string;
};

export function railKey(filter: DealFilter) {
  return `${filter.type ?? ""}|${filter.locality ?? ""}|${filter.city ?? ""}`;
}
