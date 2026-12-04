# RFC 0027 — Busca e cartão de trabalho no celular

- Status: aceita
- Escopo: tema Angular (`frontend/themes/custom`)
- Complementa a [RFC 0026](0026-sistema-visual-folha-de-rosto.md); o desktop
  não muda

## Contexto

Nos resultados de busca, nas coleções, nos recentes da home e nas abas dos
perfis, cada trabalho mostrava título, todos os autores, orientação, curso e
campus. No celular, isso deixava cerca de dois trabalhos por tela e dificultava
localizar um título. O painel de filtros oficial entrava pela lateral e
cobria a lista inteira. A biblioteca aprovou os mockups mobile (canvas
“Telas mobile — Folha de Rosto”), nas variantes A do cartão e dos filtros.

## Decisão

Abaixo de 768 px (`isXsOrSm`, o mesmo limite do DSpace):

- **Cartão**: linha de contexto (tipo e selo de acesso), título com até três
  linhas e uma linha de apoio com autoria e ano. Com até dois autores, os dois
  aparecem; com três ou mais, aparece o primeiro e “e outros N”. Os nomes
  mantêm a forma catalográfica e podem ser encurtados com reticências; “e
  outros N” e o ano não são. O link do trabalho continua sendo o título.
- **Mais detalhes**: botão de 44 px, fechado por padrão, que abre no próprio
  cartão orientação, coorientação, curso, campus, um trecho de três linhas do
  resumo e “Abrir trabalho”. Avaliadores e área CNPq ficam só na página do
  trabalho. O trecho usa o primeiro valor de `dc.description.abstract` da
  resposta pública; a escolha entre idiomas continua na página do trabalho.
- **Selo de acesso**: texto e ícone (cadeado aberto ou fechado); a cor só
  reforça.
- **Busca**: contagem de resultados acima da lista e barra fixa no rodapé da
  tela, ao alcance do polegar, com “Filtros” (com o número de valores
  aplicados) e “Ordenar”. A barra vem antes da lista na ordem de leitura.
- **Filtros**: painel inferior (`NgbOffcanvas`) com os filtros aplicados
  removíveis, as facetas da configuração atual e “Mostrar N resultados”. Os
  filtros continuam aplicados no momento da escolha, como no DSpace; o botão
  só fecha o painel.
- **Ordenação**: painel inferior com as opções de ordenação da configuração
  Discovery atual, com a opção ativa marcada.
- **Filtros aplicados** ficam em uma linha com rolagem lateral, e a paginação
  mostra anterior, página atual e próxima, todos com 44 px.

A partir de 768 px, o modelo da busca e o cartão são os da RFC 0026.

## Fora do escopo

- Facetas de autoria, orientação e acesso na busca de trabalhos. Elas exigem
  alterar `academic_works_search` e reindexar o Discovery, e dependem de
  decisão própria. O painel mostra as facetas configuradas hoje.
- Versão do brasão para fundo escuro e logo definitiva da Biblioteca.

## Implementação

- `app/shared/object-list/.../item/item-search-result-list-element.component.*`:
  partes compactas do cartão exibidas apenas abaixo de 768 px.
- `app/item-page/simple/work/work-context.ts`: `authorSummary`.
- `app/shared/search/search.component.*`: extensão do `SearchComponent`
  oficial carregada pelo `ThemedSearchComponent`; a lateral oficial continua
  a partir de 768 px.
- `app/shared/search/search-mobile.ts`: contagem de filtros e ordenação atual.
- `styles/_search.scss`: painéis inferiores, filtros aplicados e paginação.
- Testes: `tests/frontend/folha-de-rosto-helpers.test.mjs`.

## Consequências operacionais

Produção exige nova imagem Angular pelo workflow. Não há mudança de
configuração, Discovery, metadados ou dados persistidos. O `SearchComponent`
do tema copia o modelo oficial do DSpace 10.1; uma atualização do DSpace deve
comparar esse modelo com o oficial.
