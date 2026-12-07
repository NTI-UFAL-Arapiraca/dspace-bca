import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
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
  readonly name = input<string>();
  readonly collectionCode = input<string>();
  readonly code = computed(() => sucupiraCode(this.collectionCode()));
  readonly link = computed(() => {
    const code = this.code();
    return code && sucupiraUrl(code);
  });
}
