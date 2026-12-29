import type { MetadataMap } from '@dspace/core/shared/metadata.models';

import type { CitationOutput, CitationStyle } from './citation-options';

type WorkKind = 'academic' | 'article' | 'book' | 'other';

export interface CitationMetadata {
  id: string;
  kind: WorkKind;
  type?: string;
  title?: string;
  authors: string[];
  year?: string;
  degree?: string;
  program?: string;
  /** "Licenciatura em Pedagogia", or whichever of degree and program is recorded. */
  course?: string;
  publisher?: string;
  place?: string;
  journal?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  extent?: string;
  doi?: string;
  url?: string;
}

function values(metadata: MetadataMap, field: string): string[] {
  return (metadata?.[field] ?? []).map(({ value }) => value?.trim()).filter(Boolean);
}

export function savedCitations(metadata: MetadataMap): string[] {
  return values(metadata, 'dc.identifier.citation');
}

function normalizeType(type = ''): string {
  return type.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function kindOf(type?: string): WorkKind {
  const normalized = normalizeType(type);
  if (/tese|dissertacao|monografia|thesis|trabalho de conclusao|\btcc\b/.test(normalized)) {
    return 'academic';
  }
  if (/artigo|article/.test(normalized)) {
    return 'article';
  }
  if (/^(?:livros?|books?|e-?book)(?:\s+\[recurso eletronico\])?$/.test(normalized)) {
    return 'book';
  }
  return 'other';
}

/** Type as written in a reference: no acronym, medium or availability remarks. */
function academicType(type: string, isCourseCompletion: boolean): string {
  if (isCourseCompletion) {
    return 'Trabalho de Conclusão de Curso';
  }
  return type.replace(/\s*[([].*$/, '') || type;
}

/**
 * Values recorded in the item prevail for degree, institution and city. The
 * owning collection completes academic works only: an article or book kept in
 * a course collection was not necessarily published by the institution.
 */
export function citationMetadata(id: string, metadata: MetadataMap, url: string, collection: MetadataMap = {}): CitationMetadata {
  const first = (...fields: string[]): string | undefined =>
    fields.flatMap((field) => values(metadata, field))[0];

  const types = values(metadata, 'dc.type');
  const type = types.find((value) => kindOf(value) !== 'other') ?? types[0];
  const kind = kindOf(type);
  const ofCourse = (...fields: string[]): string | undefined => kind === 'academic' ?
    fields.flatMap((field) => values(collection, field))[0] : undefined;
  const isCourseCompletion = /trabalho de conclusao|\btcc\b|bachelor thesis/.test(normalizeType(type));
  const authors = values(metadata, 'dc.contributor.author');
  const start = first('oaire.citation.startPage');
  const end = first('oaire.citation.endPage');
  const pages = start && end && start !== end ? `${start}–${end}` : start ?? end;
  const doi = first('dc.identifier.doi')?.replace(/^(?:doi:\s*|https?:\/\/(?:dx\.)?doi\.org\/)/i, '');

  const degree = first('thesis.degree.name', 'dc.type.degree') ?? ofCourse('local.citation.degree');
  const program = ofCourse('local.citation.program', 'local.program.name') ?? first('thesis.degree.discipline') ??
    (isCourseCompletion ? first('local.course.name') : undefined);

  return {
    id,
    kind,
    type: type && kind === 'academic' ? academicType(type, isCourseCompletion) : type,
    title: first('dc.title'),
    authors: [...new Set(authors.length ? authors : values(metadata, 'dc.creator'))],
    year: first('dc.date.issued')?.match(/^\d{4}(?=$|-)/)?.[0],
    degree,
    program,
    course: [...new Set([degree, program].filter(Boolean))].join(' em ') || undefined,
    publisher: kind === 'academic' ?
      first('thesis.degree.grantor', 'dc.publisher') ?? ofCourse('local.citation.institution') : first('dc.publisher'),
    place: first('dc.publisher.place') ?? ofCourse('local.citation.place'),
    journal: first('oaire.citation.title', 'journal.title', 'dc.relation.ispartof'),
    volume: first('oaire.citation.volume'),
    issue: first('oaire.citation.issue'),
    pages,
    extent: first('dc.format.extent'),
    doi: doi && /^10\.\d{4,}\/[\S]+$/i.test(doi) ? doi : undefined,
    url: url || undefined,
  };
}

const baseFields = ['authors', 'title', 'year'] as const;
const academicFields = ['degree', 'program', 'publisher'] as const;
const articleFields = ['journal', 'volume', 'issue', 'pages'] as const;

export type MissingCitationField = typeof baseFields[number] | typeof academicFields[number] |
  typeof articleFields[number] | 'type' | 'place' | 'url';

export function missingCitationFields(
  work: CitationMetadata,
  style: CitationStyle,
  output: CitationOutput = 'bibliography',
): MissingCitationField[] {
  if (output === 'citation') {
    return baseFields.filter((field) => field === 'authors' ? !work.authors.length : !work[field]);
  }
  const fields: MissingCitationField[] = [...baseFields];
  switch (work.kind) {
    case 'academic':
      fields.push(...academicFields);
      break;
    case 'article':
      fields.push(...articleFields);
      break;
    case 'book':
      fields.push('publisher');
      break;
    default:
      fields.push('type');
  }
  if (output === 'bibliography' && ((style === 'abnt' && work.kind !== 'other') ||
      (style === 'vancouver' && (work.kind === 'academic' || work.kind === 'book')))) {
    fields.push('place');
  }
  if (output === 'bibliography' && !work.doi) {
    fields.push('url');
  }
  return fields.filter((field) => field === 'authors' ? work.authors.length === 0 : !work[field]);
}
