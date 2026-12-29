import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnChanges,
  signal,
  SimpleChanges,
  TemplateRef,
} from '@angular/core';
import { Collection } from '@dspace/core/shared/collection.model';
import { Item } from '@dspace/core/shared/item.model';
import { NgbModal, NgbModalRef } from '@ng-bootstrap/ng-bootstrap';
import { TranslateModule } from '@ngx-translate/core';

import {
  copyText,
  TextPart,
} from '../copy-text';
import { permanentLink } from '../work-access-state';
import { abntParts, abntReference } from './abnt-reference';
import {
  citationMetadata,
  missingCitationFields,
  savedCitations,
} from './citation-metadata';
import {
  citationExportExtension,
  CitationLanguage,
  citationLanguages,
  CitationOutput,
  citationOutputs,
  CitationStyle,
  citationStyleGroups,
} from './citation-options';

type GenerationState = 'ready' | 'loading' | 'failed';

@Component({
  selector: 'ds-work-citation',
  templateUrl: './work-citation.component.html',
  styleUrl: './work-citation.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TranslateModule],
})
export class WorkCitationComponent implements OnChanges {
  readonly item = input.required<Item>();
  /** Owning collection, whose course data completes academic references. */
  readonly collection = input<Collection | null>();
  readonly styleGroups = citationStyleGroups;
  readonly languages = citationLanguages;
  readonly outputs = citationOutputs;
  readonly style = signal<CitationStyle>('abnt');
  readonly language = signal<CitationLanguage>('pt-BR');
  readonly output = signal<CitationOutput>('bibliography');
  readonly extension = computed(() => citationExportExtension(this.output()));
  readonly languageFixed = computed(() => this.style() === 'abnt');
  readonly outputLanguage = computed(() => this.languageFixed() ? 'pt-BR' : this.language());
  readonly state = signal<GenerationState>('ready');
  readonly result = signal('');
  readonly saved = computed(() => savedCitations(this.item().metadata));
  readonly savedCopy = signal<{ index: number; success: boolean } | undefined>(undefined);
  readonly resultCopy = signal<boolean | undefined>(undefined);
  /** Result split by the bold and italics that the ABNT reference requires. */
  readonly resultParts = computed<TextPart[]>(() => this.style() === 'abnt' && this.output() === 'bibliography' ?
    abntParts(this.result(), this.work()) : [{ text: this.result() }]);
  readonly missing = computed(() => missingCitationFields(this.work(), this.style(), this.output()));

  private readonly doc = inject(DOCUMENT);
  private readonly modals = inject(NgbModal);
  private readonly pageUrl = signal('');
  private readonly work = computed(() => {
    const item = this.item();
    const uris = item.allMetadataValues('dc.identifier.uri').map((uri) => uri.trim());
    return citationMetadata(item.uuid, item.metadata, permanentLink(uris, this.pageUrl()), this.collection()?.metadata);
  });
  private dialog?: NgbModalRef;
  private generation = 0;
  private resultCopyRequest = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.generation++;
      this.resultCopyRequest++;
      this.dialog?.dismiss();
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (this.dialog && changes['collection']) {
      void this.generate();
    }
  }

  open(content: TemplateRef<unknown>): void {
    const location = this.doc.defaultView?.location;
    this.pageUrl.set(location ? location.origin + location.pathname : '');
    const dialog = this.modals.open(content, { ariaLabelledBy: 'work-citation-title', size: 'lg', scrollable: true });
    this.dialog = dialog;
    dialog.hidden.subscribe(() => {
      if (this.dialog === dialog) {
        this.dialog = undefined;
      }
    });
    void this.generate();
  }

  selectStyle(value: string): void {
    const match = this.styleGroups.flatMap<CitationStyle>((group) => group.styles.map((style) => style.id))
      .find((id) => id === value);
    if (match) {
      this.style.set(match);
      void this.generate();
    }
  }

  selectLanguage(value: string): void {
    const match = this.languages.find((language) => language.id === value);
    if (match) {
      this.language.set(match.id);
      void this.generate();
    }
  }

  selectOutput(value: string): void {
    const match = this.outputs.find((output) => output === value);
    if (match) {
      this.output.set(match);
      void this.generate();
    }
  }

  async generate(): Promise<void> {
    const request = ++this.generation;
    this.resultCopyRequest++;
    const work = this.work();
    const output = this.output();
    const style = this.style();
    const language = this.outputLanguage();
    this.result.set('');
    this.resultCopy.set(undefined);
    this.state.set('ready');
    if (!work.title && work.authors.length === 0) {
      return;
    }
    if (style === 'abnt' && output === 'bibliography') {
      this.result.set(abntReference(work, new Date()));
      return;
    }

    this.state.set('loading');
    try {
      const { formatCitation } = await import('./citation-styles');
      const text = await formatCitation(work, output, style, language, (file) => this.readAsset(file));
      if (request === this.generation) {
        this.result.set(text);
        this.state.set('ready');
      }
    } catch {
      if (request === this.generation) {
        this.state.set('failed');
      }
    }
  }

  downloadResult(): void {
    const extension = this.extension();
    const result = this.result();
    if (!extension || !result) {
      return;
    }
    const url = URL.createObjectURL(new Blob([result + '\n'], { type: 'text/plain;charset=utf-8' }));
    const anchor = this.doc.createElement('a');
    anchor.href = url;
    anchor.download = `citacao.${extension}`;
    anchor.click();
    // Keep the URL alive until the browser starts the download.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private async readAsset(file: string): Promise<string> {
    const response = await fetch(new URL(`assets/citations/${file}`, this.doc.baseURI));
    if (!response.ok) {
      throw new Error(`Citation resource ${file} returned HTTP ${response.status}`);
    }
    return response.text();
  }

  async copySaved(text: string, index: number): Promise<void> {
    const success = await copyText(text, this.doc);
    this.savedCopy.set({ index, success });
  }

  async copyResult(): Promise<void> {
    const request = ++this.resultCopyRequest;
    const copied = await copyText(this.result(), this.doc, this.resultParts());
    if (request === this.resultCopyRequest) {
      this.resultCopy.set(copied);
    }
  }
}
