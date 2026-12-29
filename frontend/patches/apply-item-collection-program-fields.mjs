import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const [editorDirectory] = process.argv.slice(2);
if (!editorDirectory) {
  throw new Error('Usage: node apply-item-collection-program-fields.mjs <dso-edit-metadata directory>');
}

// Filter the interface only. Leave the form model intact so saving other
// metadata never sends removals for any legacy program values.
const changes = [
  ['dso-edit-metadata.component.ts', [
    ["import { MetadataFieldSelectorComponent } from './metadata-field-selector/metadata-field-selector.component';",
      `import {
  isEditableMetadataField,
  MetadataFieldSelectorComponent,
} from './metadata-field-selector/metadata-field-selector.component';`],
    ['  form: DsoEditMetadataForm;', `  form: DsoEditMetadataForm;

  get editableFieldKeys(): string[] {
    return this.form.fieldKeys.filter((field) => isEditableMetadataField(this.dsoType, field));
  }`],
    ['this.isEmpty = Object.keys(this.form.fields).length === 0;', 'this.isEmpty = this.editableFieldKeys.length === 0;'],
  ]],
  ['dso-edit-metadata.component.html', [
    ['@for (mdField of form.fieldKeys; track mdField)', '@for (mdField of editableFieldKeys; track mdField)'],
  ]],
  ['metadata-field-selector/metadata-field-selector.component.ts', [
    ['@Component({', `const COLLECTION_ONLY_FIELDS = new Set([
  'local.program.name',
  'local.program.capes',
  'local.citation.degree',
  'local.citation.program',
  'local.citation.institution',
  'local.citation.place',
]);

export function isEditableMetadataField(dsoType: string, field: string): boolean {
  return dsoType !== 'item' || !COLLECTION_ONLY_FIELDS.has(field);
}

@Component({`],
    ['map((fields: string[]) => fields.indexOf(this.mdField) > -1),',
      'map((fields: string[]) => fields.includes(this.mdField) && isEditableMetadataField(this.dsoType, this.mdField)),'],
    ['    this.mdFieldOptions$.next([...currentEntries, ...list]);', `    const editableFields = list.filter((field) => isEditableMetadataField(this.dsoType, field));
    this.mdFieldOptions$.next([...currentEntries, ...editableFields]);`],
  ]],
];

for (const [relativePath, replacements] of changes) {
  const target = path.join(editorDirectory, relativePath);
  let source = readFileSync(target, 'utf8');
  for (const [before, after] of replacements) {
    const occurrences = source.split(before).length - 1;
    if (occurrences !== 1) {
      throw new Error(`Expected one match in ${relativePath}, found ${occurrences}: ${before}`);
    }
    source = source.replace(before, () => after);
  }
  writeFileSync(target, source);
}
