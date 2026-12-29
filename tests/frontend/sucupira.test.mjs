import assert from 'node:assert/strict';
import { test } from 'node:test';

import { abntReference } from '../../frontend/themes/custom/app/item-page/simple/work/citation/abnt-reference.ts';
import { citationMetadata } from '../../frontend/themes/custom/app/item-page/simple/work/citation/citation-metadata.ts';
import { sucupiraCode, sucupiraUrl } from '../../frontend/themes/custom/app/item-page/simple/work/sucupira.ts';

test('the Sucupira link searches by the program code', () => {
  const code = sucupiraCode(' 26001012033p9 ');
  assert.equal(code, '26001012033P9');
  const url = new URL(sucupiraUrl(code));
  assert.equal(url.origin, 'https://sucupira.capes.gov.br');
  assert.equal(url.pathname, '/programas');
  assert.equal(url.searchParams.get('search'), code);
});

test('empty values and course or malformed codes do not create program links', () => {
  for (const code of [undefined, '', '26001012033M9', '2600102033P9', 'https://example.com']) {
    assert.equal(sucupiraCode(code), undefined);
  }
});

test('academic references use the curated program name without adding the CAPES code', () => {
  const work = citationMetadata('sample', {
    'dc.title': [{ value: 'Um trabalho' }],
    'dc.type': [{ value: 'Dissertação' }],
    'local.program.name': [{ value: 'Nome no item' }],
    'local.program.capes': [{ value: '26001012033P9' }],
    'thesis.degree.discipline': [{ value: 'Nome anterior' }],
  }, '', { 'local.program.name': [{ value: 'Agricultura e Ambiente' }] });

  const reference = abntReference(work, new Date(2026, 11, 4));
  assert.match(reference, /Dissertação \(Agricultura e Ambiente\)/);
  assert.doesNotMatch(reference, /26001012033P9|Nome anterior|Nome no item/);
});
