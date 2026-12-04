# RFC 0032 — Cursos e coleções sem árvore expansível

- Status: aceita
- Escopo: tema Angular, formulário de coleção, metadado de coleção e contagem de itens

## Contexto

A “Lista de Comunidades” oficial mostra uma árvore fechada. Para chegar a um
curso era preciso abrir dois níveis pela seta, que passava despercebida, e o
primeiro nó (`Cadastros bibliográficos`) não leva a trabalhos.

## Decisão

`/community-list` passa a se chamar “Cursos e coleções” e lista todas as
coleções visíveis, sem nada para expandir, com busca por nome e filtro de
unidade. No celular, grupos com mais de cinco coleções mostram as cinco
primeiras e um botão para as demais.

A página é montada a partir da árvore lida da API. Nenhuma comunidade é
reconhecida pelo nome:

| Estrutura no DSpace | Apresentação |
| --- | --- |
| Comunidade do topo só com subcomunidades | É omitida; cada filha vira uma seção. Havendo mais de uma, seu nome aparece acima do título das seções. |
| Outra comunidade do topo | É uma seção. |
| Subcomunidade de uma seção, em qualquer profundidade | É um grupo com o próprio nome e link. |
| Coleção com nível | Entra no grupo do nível. |
| Coleção sem nível, ou com valor desconhecido | Entra em “Outras coleções”, ou “Coleções” se for o único grupo. |
| Coleção com `dspace.entity.type=Person` | Não aparece; a página tem um link para Pessoas. |
| Comunidade vazia | Aparece com “Ainda sem coleções”. |

O nível fica em `local.collection.level`, campo **da coleção**, opcional e
editável no formulário de coleção. Valores: `graduacao`, `graduacao-ead`,
`mestrado`, `doutorado` e `especializacao`. A lista e os rótulos são únicos
para a página e o formulário. O campo não altera itens nem `local.course.name`.

`webui.strengths.show=true` publica a contagem de itens arquivados por
comunidade e coleção. Com isso, as listas oficiais de subcomunidades e
coleções também mostram o número. A contagem vem do cache do DSpace e pode
demorar a refletir novos trabalhos.

Se alguma consulta da árvore falha, a página mostra erro e nova tentativa, em
vez de apresentar uma comunidade como vazia.

## Implantação

1. Recrie o backend, para ativar a contagem, e registre o campo com o
   `registry-loader`.
2. Publique a nova imagem Angular.
3. Simule e grave os níveis do acervo migrado com
   `scripts/prepare_collection_levels.py`
   ([instalação](../docs/guias/instalacao.md#nível-das-coleções)).

Sem o passo 3 a página funciona, com as coleções em “Outras coleções” ou
“Coleções”.

## Arquivos e validação

- Tema: `app/community-list-page/` e catálogos `pt-BR` e `en`.
- Formulário: `frontend/patches/apply-collection-level.mjs`, nos dois Dockerfiles.
- Backend: `docker-compose-rest.yml` e `backend/config/registries/academic-metadata.xml`.
- Testes: `tests/frontend/community-directory.test.mjs`,
  `tests/test_collection_levels.py` e `tests/test_academic_setup.py`.

Valide a página com e sem nível preenchido, a criação de uma comunidade no
topo e de outra dentro de uma unidade, e a edição do nível de uma coleção.
