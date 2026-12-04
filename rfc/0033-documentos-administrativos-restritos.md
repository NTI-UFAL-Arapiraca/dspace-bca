# RFC 0033 — Documentos administrativos restritos

- Status: aceita
- Escopo: backend, REST, CLI e migração

Termos de autorização, atas e fichas de avaliação do legado comprovam a
autorização de publicação, mas contêm assinaturas e dados pessoais. Eles ficam
no item do trabalho, no bundle `ADMINISTRATIVE`, que só administradores leem.

`backend/config/administrative-files.cfg` inclui esse bundle em
`core.authorization.restricted-bundle`. O DSpace então não herda as políticas
da coleção, e visitantes não leem nem listam os arquivos. A lista substitui o
padrão da versão 10.1: mantenha `TEXT`, `LICENSE` e `SWORD`. Os bundles
`ORIGINAL` e `LICENSE` não servem, pois a página completa do item os lista.

O formato `xoai` oficial do OAI-PMH publica nome, tamanho e checksum dos
arquivos de todos os bundles, sem conferir permissões. O override
`backend/config/crosswalks/oai/metadataFormats/xoai.xsl` publica somente o
bundle `ORIGINAL` e mantém o restante do registro, inclusive para coletores que
usam esse formato.

Como segunda proteção, a migração usa nomes neutros, como
`termo-de-autorizacao-12401.pdf`, em que o número é o ID do anexo no legado.
Arquivos enviados pela interface mantêm o nome original. Envie documentos
administrativos por Editar, na aba de arquivos, escolhendo o bundle
`ADMINISTRATIVE`. No bundle `ORIGINAL`, o nome é público mesmo quando o arquivo
é restrito: não inclua dados pessoais nele.

## Implantação e validação

1. `config-definition.xml` exige o arquivo novo. Recrie o serviço `dspace` logo
   após atualizar o repositório, antes de importar. REST e CLI usam o mesmo
   mount.
2. Confirme a lista:
   `docker exec dspace /dspace/bin/dspace dsprop -p core.authorization.restricted-bundle`.
3. Importe ou complete os itens pelo
   [guia da migração](../../dspace-migration/docs/guias/migracao.md#documentos-administrativos).
   O comando para se o bundle estiver exposto.
4. Limpe as respostas OAI em cache com
   `docker exec dspace /dspace/bin/dspace oai clean-cache` e confirme que um
   `GetRecord` com `metadataPrefix=xoai` só traz `ORIGINAL`.
5. Sem login, o arquivo deve responder 401 e não aparecer na página do item.
   Administradores o encontram em Editar, aba de arquivos.

A configuração vale para bundles criados depois dela. Políticas já gravadas
não são removidas.
