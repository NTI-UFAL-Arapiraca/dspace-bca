import type { CitationMetadata } from './citation-metadata';

const months = ['jan.', 'fev.', 'mar.', 'abr.', 'maio', 'jun.', 'jul.', 'ago.', 'set.', 'out.', 'nov.', 'dez.'];

function sentence(value?: string): string {
  return value && !/[.!?]$/.test(value) ? `${value}.` : value ?? '';
}

function authorName(name: string): string {
  const comma = name.indexOf(',');
  return comma > 0 ? name.slice(0, comma).toLocaleUpperCase('pt-BR') + name.slice(comma) : name;
}

function extent(value?: string): string | undefined {
  const count = value?.match(/^(\d+)(?:[.,]0+)?$/)?.[1];
  return count ? `${count} p.` : value;
}

export function abntReference(work: CitationMetadata, accessed: Date): string {
  const authors = work.authors.map(authorName).join('; ');
  const parts = [sentence(authors), sentence(work.title)];

  switch (work.kind) {
    case 'academic': {
      const academicType = work.type && work.course ? `${work.type} (${work.course})` : work.type;
      const source = [work.publisher, work.place].filter(Boolean);
      if (source.length && work.year) {
        source.push(work.year);
      }
      parts.push(sentence(work.year), sentence(extent(work.extent)),
        sentence([academicType, source.join(', ')].filter(Boolean).join(' – ')));
      break;
    }
    case 'article':
      parts.push(sentence([
        work.journal,
        work.place,
        work.volume && `v. ${work.volume}`,
        work.issue && `n. ${work.issue}`,
        work.pages && `p. ${work.pages}`,
        work.year,
      ].filter(Boolean).join(', ')));
      break;
    default: {
      const imprint = [work.place, work.publisher].filter(Boolean).join(': ');
      parts.push(sentence([imprint, work.year].filter(Boolean).join(', ')));
    }
  }

  if (work.doi) {
    parts.push(sentence(`DOI: ${work.doi}`));
  }
  if (work.url) {
    const date = `${accessed.getDate()} ${months[accessed.getMonth()]} ${accessed.getFullYear()}`;
    parts.push(sentence(`Disponível em: ${work.url}`), sentence(`Acesso em: ${date}`));
  }
  return parts.filter(Boolean).join(' ');
}

/**
 * Splits a reference around the text that ABNT highlights: the journal of an
 * article, or the title without its subtitle. Works without authors are
 * entered by title, which takes no highlight.
 */
export function abntHighlight(reference: string, work: CitationMetadata): [string, string, string] {
  const titleStart = work.title && work.authors.length ?
    reference.indexOf(work.title, work.authors.map(authorName).join('; ').length) : -1;
  const isArticle = work.kind === 'article';
  const highlighted = isArticle ? work.journal : work.title?.split(':')[0];
  const start = isArticle && highlighted && titleStart >= 0 ?
    reference.indexOf(highlighted, titleStart + (work.title?.length ?? 0)) : titleStart;
  if (!highlighted || start < 0) {
    return [reference, '', ''];
  }
  const end = start + highlighted.length;
  return [reference.slice(0, start), reference.slice(start, end), reference.slice(end)];
}
