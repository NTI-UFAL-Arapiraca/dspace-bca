export function sucupiraCode(value?: string): string | undefined {
  const code = value?.trim().toUpperCase();
  return code && /^\d{11}P\d$/.test(code) ? code : undefined;
}

export function sucupiraUrl(code: string): string {
  const query = new URLSearchParams({ search: code, size: '20', page: '0' });
  return `https://sucupira.capes.gov.br/programas?${query}`;
}
