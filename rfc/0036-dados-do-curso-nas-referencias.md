# RFC 0036 — Dados do curso nas referências geradas

- Status: aceita
- Escopo: metadados e formulário da coleção, gerador de referências e preenchimento inicial
- Complementa: [RFC 0030](0030-citacoes-de-trabalhos.md) e [RFC 0031](0031-programas-de-pos-graduacao.md)

## Contexto

A Biblioteca apontou que a referência ABNT de um TCC saía sem grau,
instituição e cidade, com o aviso de dados ausentes, e repetia a sigla “TCC”.
Os itens migrados não têm esses campos: o campus é sempre “CAMPUS ARAPIRACA”
e o grau não foi extraído. Cada curso de graduação tem um grau predominante
nas folhas de rosto, e cada coleção pertence a uma única unidade.

## Decisão

A coleção guarda os dados comuns aos seus trabalhos, em campos opcionais:

| Campo da coleção | Exemplo |
| --- | --- |
| `local.citation.degree` | `Licenciatura` |
| `local.citation.program` | `Ciências Biológicas` |
| `local.citation.institution` | `Universidade Federal de Alagoas, Campus Arapiraca, Unidade Educacional Penedo` |
| `local.citation.place` | `Penedo` |

- Só trabalhos acadêmicos usam a coleção proprietária. Artigos e livros
  continuam dependendo de dados próprios.
- Para grau, instituição e cidade, um valor do item prevalece. O nome do curso
  vem de `local.citation.program` e, se vazio, de `local.program.name`.
- O tipo aparece sem sigla nem observações de suporte: “Trabalho de Conclusão
  de Curso”, “Dissertação”, “Tese”.
- O título, sem subtítulo, sai em negrito na referência ABNT; em artigos, o
  periódico. A palavra “campus”, no nome da instituição, sai em itálico. A
  cópia leva negrito e itálico a editores de texto quando o navegador permite.
- Nada é inferido pelo nome da coleção na interface. Sem os campos, o aviso
  de dados ausentes permanece. É o caso de “Produção Acadêmica (Prof./Téc.)”,
  com trabalhos que podem ter sido defendidos em outras instituições.

Os demais estilos e as exportações usam os mesmos dados.

## Implantação

1. Registre os campos com o `registry-loader`.
2. Publique a nova imagem Angular.
3. Com a planilha `scripts/citacao-colecoes.csv` conferida pela Biblioteca,
   simule e grave com `scripts/prepare_collection_citations.py`
   ([instalação](../docs/guias/instalacao.md#dados-do-curso-nas-referências)).

Os itens não são alterados. Reverter a imagem restaura o texto anterior e
mantém os valores nas coleções.

## Arquivos e validação

- Tema: `app/item-page/simple/work/citation/` e `copy-text.ts`.
- Formulários: `frontend/patches/apply-collection-level.mjs` e
  `apply-item-collection-program-fields.mjs`, nos dois Dockerfiles.
- Backend: `backend/config/registries/academic-metadata.xml`.
- Testes: `tests/frontend/work-citation.test.mjs`,
  `tests/test_collection_citations.py` e `tests/test_academic_setup.py`.

Valide um TCC de cada unidade, uma dissertação, um artigo e a edição dos
campos no formulário da coleção.
