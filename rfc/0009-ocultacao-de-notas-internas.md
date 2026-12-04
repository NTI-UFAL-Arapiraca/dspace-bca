# RFC 0009 — Ocultação de notas internas

- Status: aceita
- Escopo: backend

## Contexto

O campo `dc.description.provenance` pode conter notas internas e deve ser
acessível apenas à administração. A migração anterior encaminhava para ele
parte das observações legadas por palavras-chave.

## Decisão

Sobrescrever `metadata.hide.dc.description.provenance=true` por variável de
ambiente no serviço REST. O valor continua disponível a administradores e para
rotinas internas do DSpace.

## Implementação

`dspace-docker/docker-compose-rest.yml`, variável
`metadata__P__hide__P__dc__P__description__P__provenance`.

## Consequências e validação

A alteração exige recriar o container do backend, sem rebuild da imagem.
As observações públicas do legado passaram a ser importadas em
`dc.description.note` conforme a [RFC 0029](0029-observacoes-publicas-do-legado.md).
