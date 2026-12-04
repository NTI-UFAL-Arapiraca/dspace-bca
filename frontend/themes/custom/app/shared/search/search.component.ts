import {
  AsyncPipe,
  NgTemplateOutlet,
} from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnDestroy,
  OnInit,
} from '@angular/core';
import { RemoteData } from '@dspace/core/data/remote-data';
import { SearchFilterConfig } from '@dspace/core/shared/search/models/search-filter-config.model';
import { SortOptions } from '@dspace/core/cache/models/sort-options.model';
import { PaginationService } from '@dspace/core/pagination/pagination.service';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { Observable } from 'rxjs';
import {
  filter,
  map,
} from 'rxjs/operators';

import { pushInOut } from '../../../../../app/shared/animations/push';
import { SearchComponent as BaseComponent } from '../../../../../app/shared/search/search.component';
import { ThemedSearchFiltersComponent } from '../../../../../app/shared/search/search-filters/themed-search-filters.component';
import { SearchLabelsComponent } from '../../../../../app/shared/search/search-labels/search-labels.component';
import { ThemedSearchResultsComponent } from '../../../../../app/shared/search/search-results/themed-search-results.component';
import { ThemedSearchSidebarComponent } from '../../../../../app/shared/search/search-sidebar/themed-search-sidebar.component';
import { SearchSwitchConfigurationComponent } from '../../../../../app/shared/search/search-switch-configuration/search-switch-configuration.component';
import { ThemedSearchFormComponent } from '../../../../../app/shared/search-form/themed-search-form.component';
import { PageWithSidebarComponent } from '../../../../../app/shared/sidebar/page-with-sidebar.component';
import {
  activeFilterCount,
  currentSortLabel,
  isCurrentSort,
  sortLabel,
} from './search-mobile';

/**
 * The official search with a phone layout (RFC 0027). From the md breakpoint
 * up the template matches DSpace 10.1. On phones the sidebar is not pushed in
 * from the side: a row under the search field shows the result count and
 * opens filters and sort options as bottom sheets; filters still apply as soon
 * as they change. Pagination and the empty state are compact.
 */
@Component({
  selector: 'ds-themed-search',
  styleUrls: ['./search.component.scss'],
  templateUrl: './search.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  animations: [pushInOut],
  imports: [
    AsyncPipe,
    NgTemplateOutlet,
    PageWithSidebarComponent,
    RouterLink,
    SearchLabelsComponent,
    SearchSwitchConfigurationComponent,
    ThemedSearchFiltersComponent,
    ThemedSearchFormComponent,
    ThemedSearchResultsComponent,
    ThemedSearchSidebarComponent,
    TranslateModule,
  ],
})
export class SearchComponent extends BaseComponent implements OnInit, OnDestroy {
  private readonly pagination = inject(PaginationService);
  private sheet?: HTMLDialogElement;

  readonly isCurrentSort = isCurrentSort;
  readonly currentSortLabel = currentSortLabel;
  readonly sortLabel = sortLabel;

  activeFilterCount$: Observable<number>;
  /** Query parameters that remove every applied filter, as in the official sidebar. */
  clearParams$: Observable<Record<string, null>>;
  /** A stable stream for the phone filters, which stay rendered. */
  filters$: Observable<RemoteData<SearchFilterConfig[]>>;

  override ngOnInit(): void {
    super.ngOnInit();
    this.filters$ = this.filtersRD$.asObservable();
    this.activeFilterCount$ = this.searchOptions$.pipe(map((options) => activeFilterCount(options?.filters)));
    this.clearParams$ = this.searchConfigService.getCurrentFrontendFilters().pipe(
      map((filters) => Object.fromEntries(Object.keys(filters).map((key) => [key, null]))),
    );
    // A sheet only makes sense on phones; rotating or resizing past md closes it.
    this.subs.push(this.isXsOrSm$.pipe(filter((small) => !small)).subscribe(() => this.closeSheet()));
  }

  hasSortSheet(sortOptions: SortOptions[] | null | undefined): boolean {
    return !!this.inPlaceSearch && (sortOptions?.length ?? 0) > 1;
  }

  openSheet(dialog: HTMLDialogElement): void {
    this.closeSheet();
    this.sheet = dialog;
    dialog.showModal();
  }

  closeSheet(): void {
    if (this.sheet?.open) {
      this.sheet.close();
    }
    this.sheet = undefined;
  }

  /** A click on the dialog element itself is a click on its backdrop. */
  closeOnBackdrop(event: MouseEvent, dialog: HTMLDialogElement): void {
    if (event.target === dialog) {
      dialog.close();
    }
  }

  goToPage(page: number): void {
    this.pagination.updateRoute(this.searchConfigService.paginationID, { page });
  }

  changeSort(option: SortOptions): void {
    this.pagination.updateRoute(this.searchConfigService.paginationID, {
      sortField: option.field,
      sortDirection: option.direction,
      page: 1,
    });
  }

  override ngOnDestroy(): void {
    this.closeSheet();
    super.ngOnDestroy();
  }
}
