import type {
  Point,
  UsageReport,
} from '@dspace/core/statistics/models/usage-report.model';

export type StatisticsScope = 'site' | 'item' | 'collection' | 'community';

/** Reports requested per scope; they match what DSpace 10.1 resolves for each object type. */
export const SCOPE_REPORTS: Record<StatisticsScope, string[]> = {
  site: ['TotalVisits'],
  item: ['TotalVisits', 'TotalVisitsPerMonth', 'TotalDownloads', 'TopCountries', 'TopCities'],
  collection: ['TotalVisits', 'TotalVisitsPerMonth', 'TopCountries', 'TopCities'],
  community: ['TotalVisits', 'TotalVisitsPerMonth', 'TopCountries', 'TopCities'],
};

export type ReportStatus = 'loading' | 'ready' | 'error';

/** One report request: each report loads and fails on its own. */
export interface ReportState {
  type: string;
  status: ReportStatus;
  report?: UsageReport;
}

/** A dashboard block and the report types it depends on, so it can be retried alone. */
export interface Section<T> {
  status: ReportStatus;
  types: string[];
  data: T | null;
}

export interface Bar {
  id: string;
  label: string;
  value: number;
  valueText: string;
  /** Length relative to the largest value of the list, 0–100. */
  width: number;
  /** Share of the list total, already formatted; empty when it does not apply. */
  share: string;
}

export interface MonthBar extends Bar {
  shortLabel: string;
  longLabel: string;
  current: boolean;
  best: boolean;
}

export interface RankingEntry extends Bar {
  rank: number;
  person: boolean;
  entityType?: string;
  context: string[];
}

/** What Discovery says about a ranked record: entity type and title-page line. */
export interface RankingDetail {
  entityType?: string;
  context: string[];
}

export interface Fact {
  key: string;
  params: Record<string, string>;
}

export interface StatisticsDashboard {
  scope: StatisticsScope;
  status: 'loading' | 'empty' | 'ready';
  visits: Section<{ value: number; text: string }>;
  downloads: Section<{ total: number; totalText: string; mainText: string; files: Bar[] }>;
  months: Section<{ bars: MonthBar[]; totalText: string; from: string; to: string; best: MonthBar | null; hasCurrent: boolean }>;
  places: Section<{ countries: Bar[]; countriesAll: Bar[]; countryCount: number; topCountry: Bar | null; cities: Bar[]; citiesAll: Bar[]; topCity: Bar | null }>;
  ranking: Section<{ top: RankingEntry | null; rest: RankingEntry[] }>;
  facts: Fact[];
}

export interface DashboardOptions {
  locale: string;
  now: Date;
  details?: Record<string, RankingDetail>;
}

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const MONTH_LABEL = new RegExp(`^(${MONTH_NAMES.join('|')}) (\\d{4})$`);
const PLACE_LIMIT = 5;
const PERSON_ENTITY = 'Person';

function valuesOf(point: Point): Record<string, unknown> {
  // The REST response uses a keyed object; the upstream Point interface declares an array.
  return (point?.values ?? {}) as unknown as Record<string, unknown>;
}

function count(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null;
}

/** Views of a point; DSpace 10.1 also reports file downloads as `views`. */
export function viewsOf(point: Point): number | null {
  return count(valuesOf(point).views);
}

/** File accesses prefer `downloads` when a backend provides it. */
export function downloadsOf(point: Point): number | null {
  return count(valuesOf(point).downloads) ?? viewsOf(point);
}

export function numberText(value: number, locale: string): string {
  return new Intl.NumberFormat(locale).format(value);
}

/** Whole percentages from 10% up; one decimal below, so small shares do not read as zero. */
export function shareText(part: number, total: number, locale: string): string {
  if (total <= 0) {
    return '';
  }
  const ratio = part / total;
  return new Intl.NumberFormat(locale, {
    style: 'percent',
    maximumFractionDigits: ratio >= 0.1 ? 0 : 1,
  }).format(ratio);
}

/** Country name in the interface language from the ISO code DSpace puts in the point id. */
export function countryName(point: Point, locale: string): string {
  const code = point.id?.trim().toUpperCase();
  if (code && /^[A-Z]{2}$/.test(code)) {
    try {
      const name = new Intl.DisplayNames([locale], { type: 'region' }).of(code);
      if (name && name !== code) {
        return name;
      }
    } catch {
      // Fall back to the backend label.
    }
  }
  return point.label || point.id;
}

function bars(points: Point[], value: (point: Point) => number | null, label: (point: Point) => string, locale: string): Bar[] {
  const accepted = points.flatMap((point) => {
    const amount = value(point);
    return amount === null ? [] : [{ point, amount }];
  }).sort((a, b) => b.amount - a.amount);
  const max = Math.max(0, ...accepted.map((entry) => entry.amount));
  const total = accepted.reduce((sum, entry) => sum + entry.amount, 0);
  return accepted.map(({ point, amount }) => ({
    id: point.id,
    label: label(point),
    value: amount,
    valueText: numberText(amount, locale),
    width: max > 0 ? amount / max * 100 : 0,
    share: shareText(amount, total, locale),
  }));
}

function pointsOf(state: ReportState | undefined, type: string): Point[] {
  return (state?.report?.points ?? []).filter((point) => point?.type === type);
}

function sectionStatus(states: (ReportState | undefined)[]): ReportStatus {
  if (states.some((state) => !state || state.status === 'loading')) {
    return 'loading';
  }
  return states.some((state) => state.status === 'error') ? 'error' : 'ready';
}

function section<T>(states: Record<string, ReportState>, types: string[], build: () => T): Section<T> {
  const status = sectionStatus(types.map((type) => states[type]));
  const failed = types.filter((type) => states[type]?.status === 'error');
  return {
    status,
    types: status === 'error' ? failed : types,
    data: status === 'ready' ? build() : null,
  };
}

function absent<T>(): Section<T> {
  return { status: 'ready', types: [], data: null };
}

/** Month and year of a `TotalVisitsPerMonth` label such as "May 2026". */
export function parseMonth(label: string): { month: number; year: number } | null {
  const match = MONTH_LABEL.exec(label?.trim() ?? '');
  return match ? { month: MONTH_NAMES.indexOf(match[1]), year: Number(match[2]) } : null;
}

function monthBars(points: Point[], locale: string, now: Date): MonthBar[] {
  const amounts = points.map((point) => viewsOf(point) ?? 0);
  const max = Math.max(0, ...amounts);
  const short = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' });
  const long = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return points.map((point, index) => {
    const amount = amounts[index];
    const parsed = parseMonth(point.label || point.id);
    const date = parsed ? new Date(Date.UTC(parsed.year, parsed.month, 1)) : null;
    const longLabel = date ? long.format(date) : (point.label || point.id);
    return {
      id: point.id,
      label: longLabel,
      shortLabel: date ? short.format(date) : (point.label || point.id),
      longLabel,
      value: amount,
      valueText: numberText(amount, locale),
      width: max > 0 ? amount / max * 100 : 0,
      share: '',
      current: !!parsed && parsed.year === now.getFullYear() && parsed.month === now.getMonth(),
      best: max > 0 && amount === max && amounts.indexOf(max) === index,
    };
  });
}

function placesWithOthers(all: Bar[], locale: string): Bar[] {
  if (all.length <= PLACE_LIMIT + 1) {
    return all;
  }
  const rest = all.slice(PLACE_LIMIT);
  const restValue = rest.reduce((sum, bar) => sum + bar.value, 0);
  const total = all.reduce((sum, bar) => sum + bar.value, 0);
  return [...all.slice(0, PLACE_LIMIT), {
    id: '__others__',
    label: String(rest.length),
    value: restValue,
    valueText: numberText(restValue, locale),
    width: all[0].value > 0 ? restValue / all[0].value * 100 : 0,
    share: shareText(restValue, total, locale),
  }];
}

function rankingEntries(points: Point[], options: DashboardOptions): RankingEntry[] {
  return bars(points, viewsOf, (point) => point.label || point.id, options.locale).map((bar, index) => {
    const detail = options.details?.[bar.id];
    return {
      ...bar,
      share: '',
      rank: index + 1,
      entityType: detail?.entityType,
      person: detail?.entityType === PERSON_ENTITY,
      context: detail?.context ?? [],
    };
  });
}

function facts(dashboard: StatisticsDashboard): Fact[] {
  if (dashboard.scope !== 'item') {
    return [];
  }
  const result: Fact[] = [];
  const downloads = dashboard.downloads.data;
  if (downloads) {
    result.push(downloads.files.length
      ? { key: downloads.files.length > 1 ? 'repository.statistics.fact.downloads-main' : 'repository.statistics.fact.downloads', params: { total: downloads.totalText, main: downloads.mainText } }
      : { key: 'repository.statistics.fact.no-downloads', params: {} });
  }
  const best = dashboard.months.data?.best;
  if (best) {
    result.push({ key: 'repository.statistics.fact.best-month', params: { month: best.longLabel, value: best.valueText } });
  }
  const places = dashboard.places.data;
  if (places?.topCountry) {
    result.push(places.topCity
      ? { key: 'repository.statistics.fact.top-place', params: { share: places.topCountry.share, country: places.topCountry.label, city: places.topCity.label } }
      : { key: 'repository.statistics.fact.top-country', params: { share: places.topCountry.share, country: places.topCountry.label } });
  }
  return result;
}

function hasUsage(dashboard: StatisticsDashboard): boolean {
  return (dashboard.visits.data?.value ?? 0) > 0
    || (dashboard.downloads.data?.total ?? 0) > 0
    || (dashboard.months.data?.bars ?? []).some((bar) => bar.value > 0)
    || (dashboard.places.data?.countriesAll.length ?? 0) > 0
    || (dashboard.places.data?.citiesAll.length ?? 0) > 0
    || (dashboard.ranking.data?.rest.length ?? 0) > 0
    || !!dashboard.ranking.data?.top;
}

/**
 * Turns the usage reports of one object into the dashboard blocks. Nothing is
 * derived beyond what the reports state: the site report is a ranking (never
 * summed into a total), and a scope total exists only when the report has a
 * point with the object's own type and UUID.
 */
export function buildStatisticsDashboard(
  reportStates: ReportState[],
  scope: StatisticsScope,
  scopeId: string,
  options: DashboardOptions,
): StatisticsDashboard {
  const { locale, now } = options;
  const states: Record<string, ReportState> = Object.fromEntries(reportStates.map((state) => [state.type, state]));
  const expected = SCOPE_REPORTS[scope];

  const visits = scope === 'site' ? absent<{ value: number; text: string }>() : section(states, ['TotalVisits'], () => {
    const point = pointsOf(states.TotalVisits, scope).find((candidate) => candidate.id === scopeId);
    const value = point ? viewsOf(point) : null;
    return value === null ? null : { value, text: numberText(value, locale) };
  });

  const downloads = scope !== 'item' ? absent<StatisticsDashboard['downloads']['data']>() : section(states, ['TotalDownloads'], () => {
    const files = bars(pointsOf(states.TotalDownloads, 'bitstream'), downloadsOf, (point) => point.label || point.id, options.locale);
    const total = files.reduce((sum, file) => sum + file.value, 0);
    return { total, totalText: numberText(total, locale), mainText: files[0]?.valueText ?? '', files };
  });

  const months = scope === 'site' ? absent<StatisticsDashboard['months']['data']>() : section(states, ['TotalVisitsPerMonth'], () => {
    const monthPoints = pointsOf(states.TotalVisitsPerMonth, 'date');
    const list = monthBars(monthPoints, locale, now);
    if (!list.length) {
      return null;
    }
    return {
      bars: list,
      totalText: numberText(list.reduce((sum, bar) => sum + bar.value, 0), locale),
      from: list[0].longLabel,
      to: list[list.length - 1].longLabel,
      best: list.find((bar) => bar.best) ?? null,
      hasCurrent: list.some((bar) => bar.current),
    };
  });

  const places = scope === 'site' ? absent<StatisticsDashboard['places']['data']>() : section(states, ['TopCountries', 'TopCities'], () => {
    const countriesAll = bars(pointsOf(states.TopCountries, 'country'), viewsOf, (point) => countryName(point, locale), locale);
    const citiesAll = bars(pointsOf(states.TopCities, 'city'), viewsOf, (point) => point.label || point.id, locale)
      .map((bar) => ({ ...bar, share: '' }));
    return {
      countries: placesWithOthers(countriesAll, locale),
      countriesAll,
      countryCount: countriesAll.length,
      topCountry: countriesAll[0] ?? null,
      cities: citiesAll.slice(0, PLACE_LIMIT),
      citiesAll,
      topCity: citiesAll[0] ?? null,
    };
  });

  const ranking = scope !== 'site' ? absent<StatisticsDashboard['ranking']['data']>() : section(states, ['TotalVisits'], () => {
    const entries = rankingEntries(pointsOf(states.TotalVisits, 'item'), options);
    return { top: entries[0] ?? null, rest: entries.slice(1) };
  });

  const dashboard: StatisticsDashboard = {
    scope,
    status: 'ready',
    visits,
    downloads,
    months,
    places,
    ranking,
    facts: [],
  };
  if (expected.some((type) => !states[type] || states[type].status === 'loading')) {
    return { ...dashboard, status: 'loading' };
  }
  const anyError = expected.some((type) => states[type].status === 'error');
  if (!anyError && !hasUsage(dashboard)) {
    return { ...dashboard, status: 'empty' };
  }
  return { ...dashboard, facts: facts(dashboard) };
}

export interface TableRow {
  label: string;
  valueText: string;
  share?: string;
  extraKey?: string;
}

/** Rows of the ranking table: position and title, visits and whether it is a profile. */
export function rankingTableRows(ranking: { top: RankingEntry | null; rest: RankingEntry[] }): TableRow[] {
  return [ranking.top, ...ranking.rest].filter((entry): entry is RankingEntry => !!entry).map((entry) => ({
    label: `${entry.rank}º ${entry.label}`,
    valueText: entry.valueText,
    extraKey: entry.person ? 'repository.statistics.tables.type.person' : 'repository.statistics.tables.type.record',
  }));
}

/** UUIDs of the ranked records, to ask Discovery for their entity type and context. */
export function rankingIds(reportStates: ReportState[]): string[] {
  const state = reportStates.find((candidate) => candidate.type === 'TotalVisits');
  return state?.status === 'ready'
    ? pointsOf(state, 'item').map((point) => point.id).filter((id) => /^[0-9a-f-]{36}$/i.test(id))
    : [];
}
