import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

// Adds the course level to the collection form (RFC 0032). Values and field
// name come from the theme directory that groups collections by level.
const [formDirectory] = process.argv.slice(2);
if (!formDirectory) throw new Error('Usage: node apply-collection-level.mjs <collection-form directory>');

const target = path.join(formDirectory, 'collection-form.component.ts');
const replacements = [
  ["import { ComColFormComponent } from '../../shared/comcol/comcol-forms/comcol-form/comcol-form.component';",
    `import {
  COLLECTION_LEVEL_FIELD,
  COLLECTION_LEVELS,
} from '../../../themes/custom/app/community-list-page/community-directory';
import { ComColFormComponent } from '../../shared/comcol/comcol-forms/comcol-form/comcol-form.component';`],
  ['  sharedWorkspaceChekbox: DynamicCheckboxModel =', `  /** Optional course level that groups the collection in the public directory. */
  levelSelection: DynamicSelectModel<string>;

  sharedWorkspaceChekbox: DynamicCheckboxModel =`],
  ['      this.formModel = entityTypes.length === 0 ?', `      this.levelSelection = new DynamicSelectModel<string>({
        id: 'level',
        name: COLLECTION_LEVEL_FIELD,
        options: ['', ...COLLECTION_LEVELS].map((value) => ({
          value,
          label: this.translate.instant(\`repository.directory.level.\${value || 'none'}\`),
        })),
      });

      this.formModel = entityTypes.length === 0 ?`],
  ['[...collectionFormModels, this.submissionDefinitionSelection,', '[...collectionFormModels, this.levelSelection, this.submissionDefinitionSelection,'],
  ['[...collectionFormModels, this.entityTypeSelection,', '[...collectionFormModels, this.levelSelection, this.entityTypeSelection,'],
];

let source = readFileSync(target, 'utf8');
for (const [before, after] of replacements) {
  const count = source.split(before).length - 1;
  if (count !== 1) throw new Error(`Expected one source location in ${path.basename(target)}, found ${count}. Review the DSpace patch.`);
  source = source.replace(before, () => after);
}
writeFileSync(target, source);
