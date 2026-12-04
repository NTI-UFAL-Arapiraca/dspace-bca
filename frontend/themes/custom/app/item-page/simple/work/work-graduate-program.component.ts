import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Item } from '@dspace/core/shared/item.model';
import { TranslateModule } from '@ngx-translate/core';

import { sucupiraCode, sucupiraUrl } from './sucupira';

@Component({
  selector: 'ds-work-graduate-program',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslateModule],
  template: `
    @if (name() || link()) {
      <div class="simple-view-element">
        <h2 class="simple-view-element-header">{{ 'repository.item.graduate-program' | translate }}</h2>
        <div class="simple-view-element-body">
          @if (name()) {
            <div>{{ name() }}</div>
          }
          @if (link(); as url) {
            <a [href]="url">{{ 'repository.item.sucupira' | translate: { code: code() } }}</a>
          }
        </div>
      </div>
    }
  `,
})
export class WorkGraduateProgramComponent {
  readonly item = input.required<Item>();
  readonly name = computed(() => this.item().firstMetadataValue('local.program.name')?.trim());
  readonly code = computed(() => sucupiraCode(this.item().firstMetadataValue('local.program.capes')));
  readonly link = computed(() => {
    const code = this.code();
    return code && sucupiraUrl(code);
  });
}
