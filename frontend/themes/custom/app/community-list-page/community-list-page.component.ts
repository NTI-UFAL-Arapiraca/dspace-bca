import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import {
  TranslateModule,
  TranslateService,
} from '@ngx-translate/core';
import {
  catchError,
  map,
  Observable,
  of,
  startWith,
  Subject,
  switchMap,
} from 'rxjs';

import { CommunityListPageComponent as BaseComponent } from '../../../../app/community-list-page/community-list-page.component';
import { ThemedLoadingComponent } from '../../../../app/shared/loading/themed-loading.component';
import { LocalNumberPipe } from '../shared/local-number.pipe';
import {
  buildDirectory,
  DirectoryGroup,
  DirectorySection,
  directoryTotals,
  filterDirectory,
} from './community-directory';
import { CommunityDirectoryService } from './community-directory.service';

interface DirectoryState {
  status: 'loading' | 'ready' | 'error';
  sections: DirectorySection[];
}

/**
 * Courses and collections with nothing to expand (RFC 0032): every collection
 * is listed under its unit and level, with a text filter and a unit filter.
 */
@Component({
  selector: 'ds-themed-community-list-page',
  templateUrl: './community-list-page.component.html',
  styleUrls: ['./community-list-page.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    LocalNumberPipe,
    RouterLink,
    ThemedLoadingComponent,
    TranslateModule,
  ],
})
export class CommunityListPageComponent extends BaseComponent {
  /** Rows shown per group on phones before "show all". Keep in sync with the SCSS. */
  readonly mobileLimit = 5;
  readonly peopleParams = { configuration: 'person' };

  private readonly directory = inject(CommunityDirectoryService);
  private readonly translate = inject(TranslateService);
  private readonly retry$ = new Subject<void>();

  readonly state = toSignal(this.retry$.pipe(
    startWith(undefined),
    switchMap(() => this.load()),
  ), { requireSync: true });

  readonly text = signal('');
  readonly sectionId = signal<string | null>(null);
  readonly expandedGroups = signal<ReadonlySet<string>>(new Set());

  readonly visible = computed(() => filterDirectory(
    this.state().sections, this.text(), this.sectionId(), (group) => this.groupLabel(group),
  ).map((section) => ({ ...section, totals: directoryTotals([section]) })));
  readonly totals = computed(() => directoryTotals(this.visible()));

  groupLabel(group: DirectoryGroup): string {
    return group.community?.name ?? this.translate.instant(`repository.directory.level.${group.level}`);
  }

  isCollapsed(group: DirectoryGroup): boolean {
    return !this.text().trim() && group.collections.length > this.mobileLimit && !this.expandedGroups().has(group.id);
  }

  expand(group: DirectoryGroup): void {
    this.expandedGroups.update((ids) => new Set([...ids, group.id]));
  }

  clear(): void {
    this.text.set('');
    this.sectionId.set(null);
  }

  retry(): void {
    this.directory.invalidate();
    this.retry$.next();
  }

  private load(): Observable<DirectoryState> {
    return this.directory.load().pipe(
      map((tree): DirectoryState => ({ status: 'ready', sections: buildDirectory(tree) })),
      catchError(() => of<DirectoryState>({ status: 'error', sections: [] })),
      startWith<DirectoryState>({ status: 'loading', sections: [] }),
    );
  }
}
