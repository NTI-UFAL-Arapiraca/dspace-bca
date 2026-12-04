import type { SortOptions } from '@dspace/core/cache/models/sort-options.model';

/** A filter applied through the URL (f.name=value,operator). */
export interface AppliedFilter {
  values?: string[];
}

/** Number of filter values applied, shown on the phone "Filtros" button. */
export function activeFilterCount(filters: AppliedFilter[] | undefined | null): number {
  return (filters ?? []).reduce((total, filter) => total + (filter?.values?.length ?? 0), 0);
}

/** Whether a sort option is the one currently applied. */
export function isCurrentSort(option: SortOptions, current: SortOptions | undefined | null): boolean {
  return !!current && option.field === current.field && option.direction === current.direction;
}

/** Sorts with a short phone label; others keep the official DSpace label. */
const SHORT_SORT_LABELS = new Set([
  'score.DESC',
  'dc.date.issued.DESC',
  'dc.date.issued.ASC',
  'dc.title.ASC',
  'dc.title.DESC',
  'dc.date.accessioned.DESC',
  'dc.date.accessioned.ASC',
]);

/** Translation key of a sort option in the phone button and sheet. */
export function sortLabel(option: SortOptions | undefined | null): string {
  if (!option) {
    return 'repository.search.phone.sort';
  }
  const key = `${option.field}.${option.direction}`;
  return SHORT_SORT_LABELS.has(key) ? `repository.sort.${key}` : `sorting.${key}`;
}

/** Translation key of the applied sort, or of the configuration's default. */
export function currentSortLabel(current: SortOptions | undefined | null, options: SortOptions[] | undefined | null): string {
  return sortLabel(current ?? options?.[0]);
}
