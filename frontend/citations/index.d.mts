export class Cite {
  constructor(data: unknown);
  format(format: string, options?: { format: string; template: string; lang: string }): string;
}

interface CslRegister {
  has(key: string): boolean;
  add(key: string, data: string): void;
}

export const csl: { templates: CslRegister; locales: CslRegister };
