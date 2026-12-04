export const citationStyleGroups = [
  {
    label: 'common',
    styles: [
      { id: 'abnt', name: 'ABNT' },
      { id: 'apa', name: 'APA (7ª ed.)' },
      { id: 'vancouver', name: 'Vancouver' },
    ],
  },
  {
    label: 'standards',
    styles: [
      { id: 'american-chemical-society', name: 'ACS' },
      { id: 'american-medical-association', name: 'AMA (11ª ed.)' },
      { id: 'chicago-author-date', name: 'Chicago (autor–data)' },
      { id: 'cse-citation-sequence', name: 'CSE (numérico)' },
      { id: 'harvard-cite-them-right', name: 'Harvard (Cite Them Right)' },
      { id: 'ieee', name: 'IEEE' },
      { id: 'iso690-author-date-en', name: 'ISO 690 (autor–data)' },
      { id: 'modern-language-association', name: 'MLA (9ª ed.)' },
    ],
  },
  {
    label: 'journals',
    styles: [
      { id: 'nature', name: 'Nature' },
      { id: 'science', name: 'Science' },
      { id: 'the-lancet', name: 'The Lancet' },
      { id: 'the-new-england-journal-of-medicine', name: 'The New England Journal of Medicine' },
    ],
  },
] as const;

export type CitationStyle = (typeof citationStyleGroups)[number]['styles'][number]['id'];

export const citationLanguages = [
  { id: 'pt-BR', name: 'Português (Brasil)' },
  { id: 'pt-PT', name: 'Português (Portugal)' },
  { id: 'en-US', name: 'English (US)' },
  { id: 'en-GB', name: 'English (UK)' },
  { id: 'es-ES', name: 'Español' },
  { id: 'fr-FR', name: 'Français' },
  { id: 'de-DE', name: 'Deutsch' },
  { id: 'it-IT', name: 'Italiano' },
] as const;

export type CitationLanguage = (typeof citationLanguages)[number]['id'];

export const citationOutputs = ['bibliography', 'citation', 'bibtex', 'biblatex', 'ris'] as const;
export type CitationOutput = (typeof citationOutputs)[number];

export function citationExportExtension(output: CitationOutput): 'bib' | 'ris' | undefined {
  switch (output) {
    case 'bibtex':
    case 'biblatex':
      return 'bib';
    case 'ris':
      return 'ris';
    default:
      return undefined;
  }
}
