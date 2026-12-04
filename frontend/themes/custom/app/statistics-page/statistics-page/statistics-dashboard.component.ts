import {
  AsyncPipe,
  NgTemplateOutlet,
} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  Input,
  OnChanges,
  ViewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { DSONameService } from '@dspace/core/breadcrumbs/dso-name.service';
import {
  getDSORoute,
  getEntityPageRoute,
} from '@dspace/core/router/utils/dso-route.utils';
import { DSpaceObject } from '@dspace/core/shared/dspace-object.model';
import {
  TranslateModule,
  TranslateService,
} from '@ngx-translate/core';
import {
  combineLatest,
  distinctUntilChanged,
  filter,
  map,
  Observable,
  of,
  shareReplay,
  startWith,
  Subject,
  switchMap,
} from 'rxjs';

import { workContext } from '../../item-page/simple/work/work-context';
import {
  buildStatisticsDashboard,
  rankingIds,
  rankingTableRows,
  RankingDetail,
  ReportState,
  SCOPE_REPORTS,
  StatisticsDashboard,
  StatisticsScope,
} from './statistics-dashboard.helpers';
import { StatisticsReportsService } from './statistics-reports.service';

/** Usage dashboard of one object: numbers, months, places and tables (RFC 0028). */
@Component({
  selector: 'ds-statistics-dashboard',
  templateUrl: './statistics-dashboard.component.html',
  styleUrls: ['./statistics-dashboard.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    AsyncPipe,
    NgTemplateOutlet,
    RouterLink,
    TranslateModule,
  ],
})
export class StatisticsDashboardComponent implements OnChanges {
  @Input({ required: true }) scope: DSpaceObject;
  @Input({ required: true }) scopeKind: StatisticsScope;

  @ViewChild('tables') tables?: ElementRef<HTMLDetailsElement>;

  dashboard$: Observable<StatisticsDashboard>;
  heading: { name: string; context: string[]; back: string };
  tablesOpen = false;
  readonly rankingRows = rankingTableRows;

  private readonly reports = inject(StatisticsReportsService);
  private readonly translate = inject(TranslateService);
  private readonly nameService = inject(DSONameService);
  private readonly retry$ = new Subject<string[]>();

  ngOnChanges(): void {
    const work = this.scopeKind === 'item' ? workContext(this.scope.metadata) : null;
    this.heading = {
      name: this.nameService.getName(this.scope),
      context: work ? [work.types[0], work.courses[0], work.year].filter((value): value is string => !!value) : [],
      back: this.scopeKind === 'site' ? '/home' : getDSORoute(this.scope),
    };
    const states$ = this.reportStates$();
    const details$ = this.scopeKind === 'site' ? this.rankingDetails$(states$) : of({});
    const locale$ = this.translate.onLangChange.pipe(
      map((event) => event.lang),
      startWith(this.translate.currentLang),
      map((lang) => lang || 'pt-BR'),
    );
    this.dashboard$ = combineLatest([states$, details$, locale$]).pipe(
      map(([states, details, locale]) => buildStatisticsDashboard(states, this.scopeKind, this.scope.id, {
        locale,
        now: new Date(),
        details,
      })),
    );
  }

  /** Asks again only for the reports of a failed block. */
  retry(types: string[]): void {
    this.retry$.next(types);
  }

  /** Opens the tables and moves focus there; runs only on user clicks, never during SSR. */
  openTables(): void {
    this.tablesOpen = true;
    const details = this.tables?.nativeElement;
    if (details) {
      details.open = true;
      details.scrollIntoView({ block: 'start' });
      details.querySelector('summary')?.focus();
    }
  }

  rankingRoute(entityType: string | undefined, id: string): string {
    return getEntityPageRoute(entityType, id);
  }

  private reportStates$(): Observable<ReportState[]> {
    const types = SCOPE_REPORTS[this.scopeKind];
    return combineLatest(types.map((type) => this.retry$.pipe(
      filter((failed) => failed.includes(type)),
      map(() => true),
      startWith(false),
      switchMap((fresh) => this.scopeKind === 'site'
        ? this.reports.siteRanking(this.scope, fresh)
        : this.reports.report(this.scope.id, type, fresh)),
    ))).pipe(shareReplay({ bufferSize: 1, refCount: true }));
  }

  private rankingDetails$(states$: Observable<ReportState[]>): Observable<Record<string, RankingDetail>> {
    return states$.pipe(
      map((states) => rankingIds(states).join(',')),
      distinctUntilChanged(),
      switchMap((ids) => ids ? this.reports.rankingDetails(ids.split(',')).pipe(startWith({})) : of({})),
    );
  }
}
