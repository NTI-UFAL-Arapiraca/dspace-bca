import {
  inject,
  Injectable,
} from '@angular/core';
import { RequestParam } from '@dspace/core/cache/models/request-param.model';
import { PaginationComponentOptions } from '@dspace/core/pagination/pagination-component-options.model';
import { DSpaceObject } from '@dspace/core/shared/dspace-object.model';
import { DSpaceObjectType } from '@dspace/core/shared/dspace-object-type.model';
import { Item } from '@dspace/core/shared/item.model';
import { getFirstCompletedRemoteData } from '@dspace/core/shared/operators';
import { PaginatedSearchOptions } from '@dspace/core/shared/search/models/paginated-search-options.model';
import { UsageReportDataService } from '@dspace/core/statistics/usage-report-data.service';
import {
  catchError,
  map,
  Observable,
  of,
  startWith,
} from 'rxjs';

import { SearchService } from '../../../../../app/shared/search/search.service';
import { workContext } from '../../item-page/simple/work/work-context';
import {
  RankingDetail,
  ReportState,
} from './statistics-dashboard.helpers';

/**
 * Loads usage reports one by one, so a failing report becomes an error state
 * of its own block instead of keeping the whole page in "loading".
 */
@Injectable({ providedIn: 'root' })
export class StatisticsReportsService {
  private readonly usageReports = inject(UsageReportDataService);
  private readonly search = inject(SearchService);

  /** `GET /statistics/usagereports/{uuid}_{type}`; `fresh` skips the cache on retry. */
  report(scopeId: string, type: string, fresh = false): Observable<ReportState> {
    return this.usageReports.findById(`${scopeId}_${type}`, !fresh, true).pipe(
      getFirstCompletedRemoteData(),
      map((rd): ReportState => rd.hasSucceeded && rd.payload
        ? { type, status: 'ready', report: rd.payload }
        : { type, status: 'error' }),
      catchError(() => of<ReportState>({ type, status: 'error' })),
      startWith<ReportState>({ type, status: 'loading' }),
    );
  }

  /**
   * The repository ranking only exists in `search/object` for the Site: the
   * single-report endpoint resolves the Site's own visits instead.
   */
  siteRanking(site: DSpaceObject, fresh = false): Observable<ReportState> {
    const type = 'TotalVisits';
    return this.usageReports.searchBy('object', {
      searchParams: [new RequestParam('uri', site._links.self.href)],
      currentPage: 0,
      elementsPerPage: 10,
    }, !fresh, true).pipe(
      getFirstCompletedRemoteData(),
      map((rd): ReportState => {
        const report = rd.hasSucceeded ? rd.payload?.page?.find((candidate) => candidate.reportType === type) : undefined;
        return report ? { type, status: 'ready', report } : { type, status: 'error' };
      }),
      catchError(() => of<ReportState>({ type, status: 'error' })),
      startWith<ReportState>({ type, status: 'loading' }),
    );
  }

  /**
   * Entity type and title-page line of the ranked records, in one Discovery
   * request. Failures leave the ranking without these details.
   */
  rankingDetails(ids: string[]): Observable<Record<string, RankingDetail>> {
    if (!ids.length) {
      return of({});
    }
    const options = new PaginatedSearchOptions({
      query: `search.resourceid:(${ids.join(' OR ')})`,
      dsoTypes: [DSpaceObjectType.ITEM],
      pagination: Object.assign(new PaginationComponentOptions(), {
        id: 'statistics-ranking',
        currentPage: 1,
        pageSize: ids.length,
      }),
    });
    return this.search.search<Item>(options).pipe(
      getFirstCompletedRemoteData(),
      map((rd) => {
        const items = rd.hasSucceeded ? rd.payload?.page?.map((result) => result.indexableObject) ?? [] : [];
        return Object.fromEntries(items.filter(Boolean).map((item) => [item.id, rankingDetail(item)]));
      }),
      catchError(() => of({})),
    );
  }
}

function rankingDetail(item: Item): RankingDetail {
  const context = workContext(item.metadata);
  return {
    entityType: item.entityType || undefined,
    context: [context.types[0], context.courses[0], context.year].filter((value): value is string => !!value),
  };
}
