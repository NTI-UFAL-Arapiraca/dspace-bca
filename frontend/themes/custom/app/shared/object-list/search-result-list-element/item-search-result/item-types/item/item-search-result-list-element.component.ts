import {
  Component,
  OnInit,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Context } from '@dspace/core/shared/context.model';
import { ItemSearchResult } from '@dspace/core/shared/object-collection/item-search-result.model';
import { ViewMode } from '@dspace/core/shared/view-mode.model';
import { TranslateModule } from '@ngx-translate/core';

import { MetadataDirective } from '../../../../../../../../../app/shared/metadata.directive';
import { ThemedBadgesComponent } from '../../../../../../../../../app/shared/object-collection/shared/badges/themed-badges.component';
import { listableObjectComponent } from '../../../../../../../../../app/shared/object-collection/shared/listable-object/listable-object.decorator';
import { ItemSearchResultListElementComponent as BaseComponent } from '../../../../../../../../../app/shared/object-list/search-result-list-element/item-search-result/item-types/item/item-search-result-list-element.component';
import {
  AuthorSummary,
  authorSummary,
  workContext,
} from '../../../../../../item-page/simple/work/work-context';
import { WorkContributorsComponent } from '../../../../../work-contributors/work-contributors.component';

interface DetailRow {
  label: string;
  values: string[];
}

let nextDetailsId = 0;

/**
 * A work in result lists (search, collections, profile tabs): type and year,
 * title, authorship with advisors, course, campus and access state. Phones show
 * a compact card (RFC 0027): type, access, title and one authorship line, with
 * the other fields in a collapsed "Mais detalhes" region.
 */
@listableObjectComponent('PublicationSearchResult', ViewMode.ListElement, Context.Any, 'custom')
@listableObjectComponent(ItemSearchResult, ViewMode.ListElement, Context.Any, 'custom')
@Component({
  selector: 'ds-item-search-result-list-element',
  styleUrls: ['./item-search-result-list-element.component.scss'],
  templateUrl: './item-search-result-list-element.component.html',
  imports: [
    MetadataDirective,
    RouterLink,
    ThemedBadgesComponent,
    TranslateModule,
    WorkContributorsComponent,
  ],
})
export class ItemSearchResultListElementComponent extends BaseComponent implements OnInit {
  readonly detailsOpen = signal(false);
  readonly detailsId = `work-result-details-${nextDetailsId++}`;

  authors: AuthorSummary = { shown: [], others: 0 };
  details: DetailRow[] = [];
  excerpt?: string;

  get work() {
    return workContext(this.dso?.metadata);
  }

  override ngOnInit(): void {
    super.ngOnInit();
    if (!this.dso) {
      return;
    }
    const ctx = this.work;
    this.authors = authorSummary(this.dso.allMetadataValues(this.authorMetadata, this.placeholderFilter));
    this.details = [
      { label: 'repository.item.byline.advisors', values: this.dso.allMetadataValues('dc.contributor.advisor') },
      { label: 'repository.item.byline.coadvisors', values: this.dso.allMetadataValues('dc.contributor.coadvisor') },
      { label: 'item.page.course', values: ctx.courses },
      { label: 'item.page.campus', values: ctx.campuses },
    ].filter((row) => row.values.length > 0);
    this.excerpt = this.dso.firstMetadataValue('dc.description.abstract')?.trim() || undefined;
  }
}
