import { plugins } from '@citation-js/core';
import '@citation-js/plugin-bibtex';
import '@citation-js/plugin-csl';
import '@citation-js/plugin-ris';

export { Cite } from '@citation-js/core';
export const csl = plugins.config.get('@csl');
