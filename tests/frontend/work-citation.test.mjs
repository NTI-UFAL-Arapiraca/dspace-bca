import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { abntParts, abntReference } from '../../frontend/themes/custom/app/item-page/simple/work/citation/abnt-reference.ts';
import {
  citationMetadata,
  missingCitationFields,
  savedCitations,
} from '../../frontend/themes/custom/app/item-page/simple/work/citation/citation-metadata.ts';
import {
  citationExportExtension,
  citationLanguages,
  citationOutputs,
  citationStyleGroups,
} from '../../frontend/themes/custom/app/item-page/simple/work/citation/citation-options.ts';

const link = 'https://hdl.handle.net/123456789/42';
const accessed = new Date(2026, 11, 4);
const metadata = (fields) => Object.fromEntries(Object.entries(fields)
  .map(([key, values]) => [key, [values].flat().map((value) => ({ value }))]));

test('references entered by catalogers stay separate from generated references', () => {
  const item = metadata({
    'dc.identifier.citation': ['Silva, Ana. Referência completa.', ' ', 'Outra edição.'],
    'dc.description.note': 'Texto do legado.',
  });
  assert.deepEqual(savedCitations(item), ['Silva, Ana. Referência completa.', 'Outra edição.']);
  assert.deepEqual(missingCitationFields(citationMetadata('1', item, ''), 'abnt'),
    ['authors', 'title', 'year', 'type', 'url']);
});

test('the migrated TCC uses its course and reports missing degree, institution and city', () => {
  const item = metadata({
    'dc.type': 'TCC - Trabalho de Conclusão de Curso',
    'dc.title': 'Trabalho de teste',
    'dc.contributor.author': ['Silva, Ana', 'Santos, Luís'],
    'dc.creator': 'Outro, Nome',
    'dc.date.issued': '2025',
    'local.date.defense': '2024-12-18',
    'dc.format.extent': '45.0',
    'local.course.name': 'Pedagogia',
    'local.campus.name': 'Unidade Educacional',
    'dc.description.note': 'Texto do legado.',
  });
  const work = citationMetadata('2', item, link);
  assert.deepEqual(missingCitationFields(work, 'abnt'), ['degree', 'publisher', 'place']);
  assert.deepEqual(missingCitationFields(work, 'apa'), ['degree', 'publisher']);
  const reference = abntReference(work, accessed);
  assert.match(reference, /^SILVA, Ana; SANTOS, Luís\. Trabalho de teste\. 2025\. 45 p\./);
  assert.match(reference, /\(Pedagogia\)\. Disponível/);
  assert.match(reference, /42\. Acesso em: 4 dez\. 2026\.$/);
  assert.doesNotMatch(reference, /2024|Unidade Educacional|Outro|Texto do legado/);
});

test('the owning collection completes a TCC with degree, institution and city', () => {
  const collection = metadata({
    'local.citation.degree': 'Licenciatura',
    'local.citation.program': 'Ciências Biológicas',
    'local.citation.institution': 'Universidade Federal de Alagoas, Campus Arapiraca, Unidade Educacional Penedo',
    'local.citation.place': 'Penedo',
  });
  const fields = {
    'dc.type': 'TCC - Trabalho de Conclusão de Curso',
    'dc.title': 'Peixes: um estudo',
    'dc.contributor.author': 'Silva, Ana',
    'dc.date.issued': '2025',
    'dc.format.extent': '45',
    'local.course.name': 'Ciências Biológicas (U. E. Penedo)',
  };
  const work = citationMetadata('9', metadata(fields), link, collection);
  assert.deepEqual(missingCitationFields(work, 'abnt'), []);
  const reference = abntReference(work, accessed);
  assert.ok(reference.startsWith('SILVA, Ana. Peixes: um estudo. 2025. 45 p. Trabalho de Conclusão de Curso ' +
    '(Licenciatura em Ciências Biológicas) – Universidade Federal de Alagoas, Campus Arapiraca, ' +
    'Unidade Educacional Penedo, Penedo, 2025. Disponível em:'), reference);
  assert.doesNotMatch(reference, /TCC/);

  const own = citationMetadata('9', metadata({ ...fields, 'thesis.degree.grantor': 'Outra universidade' }), link, collection);
  assert.equal(own.publisher, 'Outra universidade');
  const article = citationMetadata('9', metadata({ ...fields, 'dc.type': 'Artigo' }), link, collection);
  assert.deepEqual([article.publisher, article.place, article.course], [undefined, undefined, undefined]);
});

test('academic types lose remarks about medium and availability', () => {
  for (const [stored, expected] of [
    ['Trabalho de Conclusão de Curso (TCC) - Documentário  [recurso eletrônico]', 'Trabalho de Conclusão de Curso'],
    ['Tese (Disponível apenas na versão impressa)', 'Tese'],
    ['Dissertação', 'Dissertação'],
  ]) {
    assert.equal(citationMetadata('10', metadata({ 'dc.type': stored }), link).type, expected);
  }
});

test('the ABNT highlight covers the title without subtitle, or the journal', () => {
  const highlight = (fields) => {
    const work = citationMetadata('11', metadata(fields), link);
    const reference = abntReference(work, accessed);
    const parts = abntParts(reference, work);
    assert.equal(parts.map(({ text }) => text).join(''), reference);
    return parts.find(({ mark }) => mark === 'strong')?.text ?? '';
  };
  const base = { 'dc.type': 'TCC', 'dc.title': 'Silva: vida e obra', 'dc.contributor.author': 'Silva, Ana' };
  assert.equal(highlight(base), 'Silva');
  assert.equal(highlight({ ...base, 'dc.contributor.author': [] }), '');
  assert.equal(highlight({ ...base, 'dc.type': 'Artigo', 'oaire.citation.title': 'Revista' }), 'Revista');
  assert.equal(highlight({ ...base, 'dc.type': 'Artigo' }), '');
});

test('only the word campus of the institution is in italics', () => {
  const fields = {
    'dc.type': 'TCC',
    'dc.title': 'O campus: um estudo',
    'dc.contributor.author': 'Silva, Ana',
    'dc.date.issued': '2025',
  };
  const collection = metadata({
    'local.citation.institution': 'Universidade Federal de Alagoas, Campus Arapiraca',
    'local.citation.place': 'Arapiraca',
  });
  const marked = (item) => {
    const work = citationMetadata('12', metadata(item), 'https://example.org/campus/1', collection);
    const reference = abntReference(work, accessed);
    const parts = abntParts(reference, work);
    assert.equal(parts.map(({ text }) => text).join(''), reference);
    return parts.filter(({ mark }) => mark).map(({ text, mark }) => [mark, text]);
  };
  assert.deepEqual(marked(fields), [['strong', 'O campus'], ['em', 'Campus']]);
  assert.deepEqual(marked({ ...fields, 'dc.contributor.author': [] }), [['em', 'Campus']]);
  assert.deepEqual(marked({ ...fields, 'dc.type': 'Livros' }), [['strong', 'O campus']]);
});

test('a thesis uses structured program and institution and keeps defense separate', () => {
  const item = metadata({
    'dc.type': 'Dissertação de mestrado',
    'dc.title': 'Estudo',
    'dc.creator': 'Silva, Ana',
    'local.date.defense': '2024-12-18',
    'local.course.name': 'Outro curso',
    'thesis.degree.name': 'Mestrado',
    'thesis.degree.discipline': 'Educação',
    'thesis.degree.grantor': 'Universidade Federal de Alagoas',
    'dc.publisher.place': 'Arapiraca',
  });
  const work = citationMetadata('3', item, link);
  assert.deepEqual(missingCitationFields(work, 'abnt'), ['year']);
  assert.match(abntReference(work, accessed), /Dissertação de mestrado \(Mestrado em Educação\) – Universidade Federal de Alagoas, Arapiraca/);
  assert.equal(citationMetadata('3', { ...item, 'thesis.degree.discipline': [] }, link).program, undefined);
});

test('an article uses its journal, volume, issue, page range and explicit DOI', () => {
  const work = citationMetadata('4', metadata({
    'dc.type': 'journal article',
    'dc.title': 'Estudo',
    'dc.contributor.author': 'Silva, Ana',
    'dc.date.issued': '2025-04',
    'dc.identifier.doi': 'https://doi.org/10.1234/estudo',
    'oaire.citation.title': 'Revista',
    'oaire.citation.volume': '12',
    'oaire.citation.issue': '2',
    'oaire.citation.startPage': '23',
    'oaire.citation.endPage': '31',
  }), '');
  assert.deepEqual(missingCitationFields(work, 'abnt'), ['place']);
  assert.deepEqual(missingCitationFields(work, 'vancouver'), []);
  assert.match(abntReference(work, accessed), /Revista, v\. 12, n\. 2, p\. 23–31, 2025\. DOI: 10\.1234\/estudo\./);
});

test('an unstructured article reports missing publication details without interpreting notes', () => {
  const work = citationMetadata('5', metadata({
    'dc.type': 'Artigo',
    'dc.title': 'Estudo',
    'dc.contributor.author': 'Silva, Ana',
    'dc.date.issued': '2025',
    'dc.description.note': 'Revista, v. 12. https://doi.org/10.1234/estudo',
  }), link);
  assert.deepEqual(missingCitationFields(work, 'abnt'), ['journal', 'volume', 'issue', 'pages', 'place']);
  assert.doesNotMatch(abntReference(work, accessed), /Revista|DOI/);
});

test('legacy book and e-book labels use the book model', () => {
  for (const type of ['Livros', 'E-book [recurso eletrônico]']) {
    const work = citationMetadata('6', metadata({
      'dc.type': type,
      'dc.title': 'Estudo',
      'dc.contributor.author': 'Silva, Ana',
      'dc.date.issued': '2025',
    }), link);
    assert.deepEqual(missingCitationFields(work, 'abnt'), ['publisher', 'place']);
  }
});

test('the selector has complete local CSL assets and downloadable export extensions', () => {
  const assets = new URL('../../frontend/citations/csl/', import.meta.url);
  for (const { id } of citationStyleGroups.flatMap((group) => group.styles)) {
    // Vancouver is included with the pinned CSL plugin.
    if (id !== 'vancouver') {
      assert.ok(existsSync(new URL(`${id}.csl`, assets)), id);
    }
  }
  for (const { id } of citationLanguages) {
    assert.ok(existsSync(new URL(`locales-${id}.xml`, assets)), id);
  }
  assert.deepEqual(citationOutputs.map(citationExportExtension),
    [undefined, undefined, 'bib', 'bib', 'ris']);
});

test('an in-text citation reports missing core data without asking for journal fields', () => {
  const work = citationMetadata('8', metadata({
    'dc.title': 'Um artigo',
    'dc.type': 'Artigo',
  }), '');
  assert.deepEqual(missingCitationFields(work, 'nature', 'citation'), ['authors', 'year']);
  assert.deepEqual(missingCitationFields(work, 'nature', 'bibliography'),
    ['authors', 'year', 'journal', 'volume', 'issue', 'pages', 'url']);
});
