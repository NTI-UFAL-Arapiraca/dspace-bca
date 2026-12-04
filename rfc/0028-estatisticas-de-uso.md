# RFC 0028 — Estatísticas de uso legíveis

- Status: aceita
- Escopo: tema Angular (`frontend/themes/custom`)
- Complementa a [RFC 0026](0026-sistema-visual-folha-de-rosto.md); não altera
  backend, Solr nem configuração

## Contexto

As páginas de estatísticas do repositório, das comunidades, das coleções e dos
trabalhos mostravam os relatórios do DSpace quase como vinham da API. Alunos,
docentes e bibliotecários não conseguiam dizer rapidamente quantas vezes um
trabalho foi baixado ou de onde vinham as visitas. A biblioteca aprovou o
redesign no canvas “Estatísticas de uso — Folha de Rosto” e decidiu manter a
janela mensal padrão.

O desenho se limita ao que a REST do DSpace 10.1 entrega
(`UsageReportUtils`, `usage-statistics.cfg`):

| Escopo | Relatórios | Observações |
| --- | --- | --- |
| Repositório | `TotalVisits` via `search/object` | As páginas mais visitadas (`topItemsLimit`, padrão 10), incluindo perfis Person. Não há total, meses nem origem. |
| Comunidade e coleção | `TotalVisits`, `TotalVisitsPerMonth`, `TopCountries`, `TopCities` | As visitas contam a página da comunidade ou coleção, não os trabalhos dentro dela. |
| Trabalho | os quatro acima e `TotalDownloads` | `TotalDownloads` traz até 10 arquivos com pelo menos um download, com o valor em `views`. |

Nenhum relatório aceita período. `TotalVisitsPerMonth` cobre o mês atual e os
seis anteriores (`usage-statistics.startDateInterval = -6`,
`endDateInterval = +1`). Países e cidades chegam a até 100 linhas e dependem da
base GeoLite2.

## Decisão

- **Ordem de leitura**: número principal, evolução mensal, origem das visitas e
  todos os números em tabela. No trabalho, os downloads vêm primeiro e são
  detalhados por arquivo. Ao lado, aparecem as visitas à página. Na comunidade
  e na coleção, as visitas à página ficam ao lado do gráfico mensal, com um
  aviso de que não somam as visitas aos trabalhos. O repositório mostra a
  página mais visitada em destaque e a lista da 2ª à última.
- **Sem dados inventados**: o repositório nunca soma o ranking em um total, e
  os pontos de outro escopo não viram total da comunidade ou da coleção. O
  resumo do trabalho (“Em resumo”) só usa números já carregados.
- **Ranking**: uma busca Discovery por `search.resourceid` dos UUIDs listados
  informa o tipo da entidade e a linha de contexto (tipo, curso e ano). Os
  perfis recebem a etiqueta “Perfil de pessoa”. Se a busca falhar, o ranking
  aparece sem esses detalhes.
- **Um relatório por requisição**: comunidade, coleção e trabalho pedem
  `/statistics/usagereports/{uuid}_{tipo}` para cada relatório, como no
  DSpace. Uma falha mostra erro só no bloco afetado, com “Tentar de novo” para
  repetir apenas aqueles relatórios sem cache. O repositório continua usando
  `search/object`, o único ponto que devolve o ranking global.
- **Estados**: esqueleto com a mesma grade enquanto qualquer relatório carrega.
  “Ainda não há acessos registrados” aparece quando não há nenhum uso.
  “Nenhum download registrado” aparece quando o trabalho tem visitas, mas não
  tem downloads. Os erros aparecem por bloco.
- **Apresentação**: barras em HTML/CSS, sem biblioteca de gráficos nem canvas,
  compatíveis com SSR. Números, porcentagens, meses e nomes de países usam o
  idioma da interface por `Intl`; o país vem do código ISO do ponto. Cada valor
  aparece em texto, e o mês em andamento também é marcado por hachura e
  legenda. O gráfico mensal é uma lista lida por leitores de tela. A seção
  “Todos os números em tabela” é a alternativa textual de cada gráfico.
- **Sistema visual**: tokens `--ufal-*` e a tipografia da RFC 0026, com modo
  escuro pelos tokens existentes. O layout parte de uma coluna no celular e
  coloca blocos lado a lado quando há largura. Os alvos de toque têm 44 px, e
  a pulsação do esqueleto só aparece com `prefers-reduced-motion:
  no-preference`.

## Fora do escopo

- Evolução diária, downloads por mês, período escolhido pelo usuário,
  referência de origem, tempo na página e mapa. A REST padrão não fornece esses
  dados.
- Janela mensal maior ou ranking com mais de 10 páginas. Exigem alterar
  `usage-statistics.startDateInterval` ou `usage-statistics.topItemsLimit` em
  decisão própria.

## Implementação

- `app/statistics-page/statistics-page/statistics-dashboard.helpers.ts`:
  composição por escopo, estados por relatório, formatação e dados das tabelas.
- `statistics-reports.service.ts`: requisições por relatório, ranking do Site
  e detalhes Discovery.
- `statistics-dashboard.component.*`: cabeçalho, blocos, estados e tabelas.
- `statistics-dashboard-page.component.*` e os quatro componentes por escopo:
  carregam o objeto pelo fluxo oficial e entregam o painel.
- Traduções `repository.statistics.*` em `assets/i18n/pt-BR.json5` e
  `en.json5`.
- Testes: `tests/frontend/statistics-dashboard.test.mjs`.

## Consequências operacionais

Produção exige nova imagem Angular pelo workflow. Não há mudança de backend,
Solr, Discovery, configuração ou dados persistidos. A página de um trabalho faz
cinco requisições de relatório, como a página oficial. A página do repositório
faz uma requisição de relatório e uma busca Discovery. Sem a GeoLite2, ou com
acessos de IPs privados, a origem aparece como “Ainda não há visitas com
localização identificada”.

A validação foi feita no ambiente local `d10dev`, que não tinha visitas com
localização nem downloads, em desktop, celular, modo claro e modo escuro. Os
estados com dados geográficos e de erro foram verificados pelos testes do
helper, não no navegador.
