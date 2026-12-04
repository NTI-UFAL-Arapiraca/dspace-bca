import {
  inject,
  Injectable,
} from '@angular/core';
import { CollectionDataService } from '@dspace/core/data/collection-data.service';
import { CommunityDataService } from '@dspace/core/data/community-data.service';
import { FindListOptions } from '@dspace/core/data/find-list-options.model';
import { PaginatedList } from '@dspace/core/data/paginated-list.model';
import { RemoteData } from '@dspace/core/data/remote-data';
import { RequestService } from '@dspace/core/data/request.service';
import { Collection } from '@dspace/core/shared/collection.model';
import { Community } from '@dspace/core/shared/community.model';
import { getFirstCompletedRemoteData } from '@dspace/core/shared/operators';
import {
  filter,
  forkJoin,
  map,
  Observable,
  of,
  switchMap,
} from 'rxjs';

import {
  COLLECTION_LEVEL_FIELD,
  DirectoryCollection,
  DirectoryCommunity,
} from './community-directory';

const PAGE_SIZE = 100;

/**
 * Reads the whole community tree visible to the current user. Any failed
 * request fails the tree, so a community is never shown as empty by mistake.
 */
@Injectable({ providedIn: 'root' })
export class CommunityDirectoryService {
  private readonly communityService = inject(CommunityDataService);
  private readonly collectionService = inject(CollectionDataService);
  private readonly requestService = inject(RequestService);

  load(): Observable<DirectoryCommunity[]> {
    return this.allPages((options) => this.communityService.findTop(options)).pipe(
      switchMap((communities) => this.toNodes(communities)),
    );
  }

  /** Makes the next load() ask the server again. */
  invalidate(): void {
    this.requestService.setStaleByHrefSubstring('/core/communities');
  }

  private toNodes(communities: Community[]): Observable<DirectoryCommunity[]> {
    return communities.length ? forkJoin(communities.map((community) => this.toNode(community))) : of([]);
  }

  private toNode(community: Community): Observable<DirectoryCommunity> {
    return forkJoin({
      communities: this.allPages((options) => this.communityService.findByParent(community.id, options)).pipe(
        switchMap((children) => this.toNodes(children)),
      ),
      collections: this.allPages((options) => this.collectionService.findByParent(community.id, options)).pipe(
        map((collections) => collections.map((collection) => this.toCollection(collection))),
      ),
    }).pipe(
      map((children) => ({ id: community.id, name: community.name, ...children })),
    );
  }

  private toCollection(collection: Collection): DirectoryCollection {
    return {
      id: collection.id,
      name: collection.name,
      level: collection.firstMetadataValue(COLLECTION_LEVEL_FIELD),
      entityType: collection.firstMetadataValue('dspace.entity.type'),
      // The backend answers -1 while webui.strengths.show is off.
      works: collection.archivedItemsCount >= 0 ? collection.archivedItemsCount : null,
    };
  }

  private allPages<T extends Community | Collection>(
    find: (options: FindListOptions) => Observable<RemoteData<PaginatedList<T>>>,
    currentPage = 1,
  ): Observable<T[]> {
    return find(Object.assign(new FindListOptions(), { currentPage, elementsPerPage: PAGE_SIZE })).pipe(
      // After a community is created or edited, wait for the new response.
      filter((rd) => !rd?.isStale),
      getFirstCompletedRemoteData(),
      switchMap((rd) => {
        if (!rd.hasSucceeded) {
          throw new Error(`Could not read the community tree: ${rd.errorMessage ?? rd.statusCode}`);
        }
        const page = rd.payload?.page ?? [];
        return currentPage < (rd.payload?.totalPages ?? 0)
          ? this.allPages(find, currentPage + 1).pipe(map((next) => [...page, ...next]))
          : of(page);
      }),
    );
  }
}
