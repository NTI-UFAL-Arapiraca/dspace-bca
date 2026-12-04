import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  buildDirectory,
  directoryTotals,
  filterDirectory,
} from '../../frontend/themes/custom/app/community-list-page/community-directory.ts';

const collection = (name, level, works = 1, entityType) => ({ id: name, name, level, works, entityType });
const community = (name, collections = [], communities = []) => ({ id: name, name, collections, communities });
const label = (group) => group.community?.name ?? { graduacao: 'Graduação', especializacao: 'Especialização' }[group.level] ?? group.level;
const people = community('Cadastros', [collection('Pessoas', undefined, 9, 'Person')]);
const units = () => community('Qualquer nome', [], [
  community('Penedo', [collection('Turismo', 'graduacao', 94), collection('Esp. Gestão', 'especializacao', 25)]),
  community('Arapiraca', [collection('Relatórios'), collection('Física', 'graduacao', 161)], [community('Outros', [collection('Eventos')])]),
]);
const names = (sections) => sections.map(({ name }) => name);

test('a top community with only subcommunities is omitted, whatever its name', () => {
  const sections = buildDirectory([people, units()]);
  assert.deepEqual(names(sections), ['Arapiraca', 'Penedo']);
  assert.ok(sections.every(({ parent }) => parent === undefined));
});

test('new communities appear on their own, including empty ones', () => {
  const sections = buildDirectory([units(), community('Editora', [collection('Livros')]), community('Nova')]);
  assert.deepEqual(names(sections), ['Editora', 'Nova', 'Arapiraca', 'Penedo']);
  assert.deepEqual(sections[0].groups.map(label), ['all']);
  assert.deepEqual(sections[1].groups, []);
});

test('several grouping communities are named in their sections', () => {
  const sections = buildDirectory([units(), community('Institutos', [], [community('Mar', [collection('Atas')])])]);
  assert.deepEqual(sections.map(({ name, parent }) => [name, parent]), [
    ['Mar', 'Institutos'], ['Arapiraca', 'Qualquer nome'], ['Penedo', 'Qualquer nome'],
  ]);
});

test('groups follow level order, then subcommunities, then unknown levels', () => {
  const [arapiraca, penedo] = buildDirectory([units()]);
  assert.deepEqual(arapiraca.groups.map(label), ['graduacao', 'Outros', 'other'].map((l) => l === 'graduacao' ? 'Graduação' : l));
  assert.deepEqual(penedo.groups.map(label), ['Graduação', 'Especialização']);
  const [odd] = buildDirectory([community('X', [collection('A', 'valor-antigo'), collection('B', '')])]);
  assert.deepEqual(names(odd.groups[0].collections), ['A', 'B']);
});

test('nested subcommunities keep their path and never lose collections', () => {
  const [section] = buildDirectory([community('X', [collection('A')], [
    community('Série', [], [community('Um', [collection('B')]), community('Vazia')]),
  ])]);
  assert.deepEqual(section.groups.map(label), ['Série › Um', 'Série › Vazia', 'other']);
});

test('the filter ignores accents and matches collections, levels and units', () => {
  const sections = buildDirectory([units()]);
  const found = (text, id = null) => filterDirectory(sections, text, id, label)
    .flatMap(({ groups }) => groups.flatMap(({ collections }) => names(collections)));
  assert.deepEqual(found('fisica'), ['Física']);
  assert.deepEqual(found(' especializacao '), ['Esp. Gestão']);
  assert.deepEqual(found('PENEDO'), ['Turismo', 'Esp. Gestão']);
  assert.deepEqual(found('turismo', 'Arapiraca'), []);
  assert.equal(found('').length, 5);
});

test('works are added only when every count is known', () => {
  assert.deepEqual(directoryTotals(buildDirectory([people, units()])), { collections: 5, works: 282 });
  assert.equal(directoryTotals(buildDirectory([community('X', [collection('A', undefined, null), collection('B')])])).works, null);
});
