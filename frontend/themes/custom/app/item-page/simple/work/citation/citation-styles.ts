import { Cite, csl } from 'dspace-bca-citations';

import type { CitationMetadata } from './citation-metadata';
import type { CitationLanguage, CitationOutput, CitationStyle } from './citation-options';

function author(name: string): { family: string; given?: string } | { literal: string } {
  const comma = name.indexOf(',');
  if (comma < 1) {
    return { literal: name };
  }
  return { family: name.slice(0, comma).trim(), given: name.slice(comma + 1).trim() };
}

function citationData(work: CitationMetadata) {
  const types = { academic: 'thesis', article: 'article-journal', book: 'book', other: 'document' };
  return {
    id: work.id,
    type: types[work.kind],
    title: work.title,
    author: work.authors.map(author),
    issued: work.year ? { 'date-parts': [[Number(work.year)]] } : undefined,
    genre: work.kind === 'academic' ? [work.type, work.degree, work.program].filter(Boolean).join(', ') : undefined,
    publisher: work.publisher,
    'publisher-place': work.place,
    'container-title': work.journal,
    volume: work.volume,
    issue: work.issue,
    page: work.pages,
    DOI: work.doi,
    URL: work.url,
  };
}

async function loadCsl(
  register: typeof csl.templates,
  key: string,
  file: string,
  readAsset: (file: string) => Promise<string>,
): Promise<void> {
  if (!register.has(key)) {
    register.add(key, await readAsset(file));
  }
}

export async function formatCitation(
  work: CitationMetadata,
  output: CitationOutput,
  style: CitationStyle,
  language: CitationLanguage,
  readAsset: (file: string) => Promise<string>,
): Promise<string> {
  const citation = new Cite([citationData(work)]);
  if (output !== 'bibliography' && output !== 'citation') {
    return citation.format(output).trim();
  }

  // Prefer the pinned CSL styles over Citation.js's built-in fallback.
  const template = style === 'vancouver' ? style : `ufal-${style}`;
  await Promise.all([
    loadCsl(csl.templates, template, `${style}.csl`, readAsset),
    loadCsl(csl.locales, language, `locales-${language}.xml`, readAsset),
  ]);
  return citation.format(output, { template, lang: language, format: 'text' }).trim();
}
