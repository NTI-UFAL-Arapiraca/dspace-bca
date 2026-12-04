import {
  inject,
  Pipe,
  PipeTransform,
} from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

/**
 * Number in the interface language ("5.792" in pt-BR). Angular's own number
 * pipe always uses en-US here, since DSpace registers no locale data. Pure:
 * DSpace reloads the page when the language changes.
 */
@Pipe({ name: 'localNumber' })
export class LocalNumberPipe implements PipeTransform {
  private readonly translate = inject(TranslateService);

  transform(value: number): string {
    return new Intl.NumberFormat(this.translate.currentLang).format(value);
  }
}
