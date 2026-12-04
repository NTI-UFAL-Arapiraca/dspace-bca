# RFC 0029 — Observações públicas do legado

- Status: aceita
- Escopo: migração, formulário e página do trabalho

## Contexto

As observações dos trabalhos eram públicas no sistema legado. A classificação
por palavras-chave encaminhava parte desse texto para citações e notas internas.

## Decisão

Migrar o conteúdo de cada observação pública para `dc.description.note`.
A biblioteca pode editar o valor depois da importação. A decisão sobre acesso
aos arquivos continua baseada nos indicadores de autorização e embargo.

## Implementação

O extrator no projeto irmão `dspace-migration` converte a marcação do editor
legado em texto, mantendo parágrafos e endereços de links. O formulário
`backend/config/submission-forms.xml` e a página de trabalho do tema usam o
rótulo Observações. A seção Citações apresenta o campo bibliográfico
`dc.identifier.citation`. O acesso administrativo a `dc.description.provenance`
segue a [RFC 0009](0009-ocultacao-de-notas-internas.md).

## Consequências e validação

Gere o SAF com o extrator atualizado antes de importar o lote. A atualização
do tema exige nova imagem Angular e o serviço REST precisa ser recriado para
carregar o formulário. Itens já importados exigem atualização por metadados
com os handles existentes.

O teste do extrator cobre parágrafos, links, o separador literal `||` e a
independência da política de embargo.
