# RFC 0030 — Citações de trabalhos

- Status: aceita
- Escopo: página pública do trabalho no tema Angular

A seção **Como citar** apresenta os valores de `dc.identifier.citation` com
uma ação de cópia por valor. A opção **Gerar citação** fica disponível nas
páginas UntypedItem e Publication, inclusive quando o campo está vazio.

O gerador usa apenas os metadados públicos do item. O modal oferece referência
bibliográfica, citação no texto e exportação em BibTeX, BibLaTeX ou RIS.
O usuário pode copiar o resultado ou baixar um arquivo bibliográfico. As
saídas em texto permitem escolher entre ABNT, APA, Vancouver, ACS, AMA,
Chicago, CSE, Harvard, IEEE, ISO 690, MLA e os estilos dos periódicos Nature,
Science, The Lancet e The New England Journal of Medicine.

Há oito variantes de idioma para os termos do estilo, incluindo português
brasileiro e europeu, inglês americano e britânico, espanhol, francês,
alemão e italiano. O modelo ABNT mantém português brasileiro. Títulos e
demais metadados conservam o texto registrado. O modelo ABNT de referência
usa autoria, título, tipo, ano e os dados do trabalho acadêmico, periódico ou
livro. A citação no texto em ABNT e os demais estilos em texto usam CSL.

Citation.js é carregado sob demanda. As definições oficiais de estilos e
idiomas são servidas pela própria interface e mantêm as revisões e a atribuição
em `frontend/citations/csl/README.md`. O DOI estruturado compõe a referência
quando disponível. O link usa a URI persistente do item ou o endereço da sua
página.

O modal lista os dados principais ausentes conforme o tipo do documento e a saída escolhida.
TCCs podem usar `local.course.name` como nome do curso. Para teses e
dissertações, o programa e o grau vêm de campos próprios quando disponíveis.
Grau, curso, instituição e cidade cadastrados na coleção completam os
trabalhos acadêmicos ([RFC 0036](0036-dados-do-curso-nas-referencias.md)).
A data é de publicação. Campus, nome do curso e observações do legado
permanecem metadados distintos de cidade, grau, programa e dados editoriais.

A alteração exige compilar uma nova imagem Angular. As dependências estão
fixadas em `frontend/citations/package-lock.json`. Os testes de metadados,
referência e lacunas podem ser executados com:

```sh
node --test tests/frontend/work-citation.test.mjs
```
