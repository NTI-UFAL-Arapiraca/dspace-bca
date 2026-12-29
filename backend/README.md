# Configuração do backend DSpace

`config/submission-forms.xml` é uma cópia da configuração oficial da branch
`dspace-10.1` do repositório `DSpace/DSpace`. O arquivo é montado diretamente
em `/dspace/config/submission-forms.xml` pelos serviços REST e CLI.

Overrides mantidos pelo projeto:

- todas as definições de `dc.description.abstract` usam `repeatable=true`;
- o seletor de idioma é habilitado com `language` e
  `common_iso_languages`;
- `pt` e `en` são oferecidos para corresponder aos qualifiers dos abstracts;
- `dc.language.iso` permanece independente e recebe `pt_BR` na migração.
- a seção `academicDetails` adiciona curso, campus, grande área CNPq,
  orientação, coorientação, banca, data de defesa, número de páginas e
  observações públicas do trabalho; a área CNPq aceita um valor por categoria vinculada;
- `dc.date.issued` é rotulado como ano de publicação; a data de defesa usa
  `local.date.defense`;
- os formulários tradicional e Publication usam seleção fechada de pessoas;
- o formulário Person inclui nome de exibição;
- três campos herdados tiveram apenas a ordem de seus elementos ajustada
  para corresponder ao DTD oficial, sem mudar seu significado.

`config/config-definition.xml` carrega `people-authority.cfg` sem substituir
`local.cfg`. O arquivo registra `MigrationPersonAuthority` e mantém a
`EPersonAuthority` oficial. `config/modules/rest.cfg` preserva a lista 10.1
de propriedades expostas e inclui `relationship.enable-virtual-metadata`.
`administrative-files.cfg` restringe o bundle `ADMINISTRATIVE` a administradores
([RFC 0033](../rfc/0033-documentos-administrativos-restritos.md)).
`crosswalks/oai/metadataFormats/xoai.xsl` publica no OAI somente os arquivos do
bundle `ORIGINAL`.

`config/emails/` traz os 32 modelos de e-mail do DSpace 10.1 traduzidos para
pt-BR, em texto puro e com os mesmos parâmetros dos oficiais. O diretório é
montado inteiro em `/dspace/config/emails` pelos serviços REST e CLI
([referência](../docs/referencia/emails.md),
[RFC 0035](../rfc/0035-modelos-de-email-em-portugues.md)).

`config/item-submission.xml` liga a seção acadêmica à submissão e à edição.
`config/spring/api/academic-discovery.xml` estende o mapa oficial de buscas
com os quatro papéis e a busca pública `academic_works_search`, usada pelos
links de curso e campus nas páginas de trabalho. `indexAlways` garante que os
campos desses filtros sejam indexados também nos trabalhos migrados sem tipo
de entidade. A configuração `academic_works_aggregates` não é usada por
páginas de busca. Ela expõe facetas para resumos, inclusive
`publicationYear`, que conta trabalhos por ano de `dc.date.issued`
([RFC 0025](../rfc/0025-faceta-de-ano-de-publicacao.md)). Alterar facetas
exige recriar `dspace` e reconstruir o índice.

O Compose REST define `user.registration=false` para bloquear o cadastro
público de contas por senha/e-mail. Contas existentes continuam podendo fazer
login; novas contas devem ser criadas por um administrador. O primeiro
administrador é criado pela CLI.

Os mounts são iguais em REST e CLI. O registro dos campos e a criação da
coleção são feitos por `scripts/prepare-academic.sh`, conforme o
[guia de instalação](../docs/guias/instalacao.md#coleção-pessoas).
`local.cnpq.area` é registrado por esse mesmo XML antes da importação SAF;
o valor reúne código e nome da grande área CNPq legada.

`local.collection.level` descreve a coleção, não o item, e agrupa a página
“Cursos e coleções”. O Compose REST define `webui.strengths.show=true` para
que a API informe quantos itens há em cada comunidade e coleção
([RFC 0032](../rfc/0032-cursos-e-colecoes-sem-arvore.md)).

Os campos `local.citation.*` também são da coleção e completam as referências
geradas para seus trabalhos acadêmicos
([RFC 0036](../rfc/0036-dados-do-curso-nas-referencias.md)).

A validação dos overrides e os comandos de atualização ficam no
[guia de operação](../docs/guias/operacao.md). Mudanças de versão exigem
reaplicar somente os overrides sobre a configuração oficial correspondente.
