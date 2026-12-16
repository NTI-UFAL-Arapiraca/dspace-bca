# RFC 0024 — Mounts de produção e prefixo público do backend

- Status: aceita
- Escopo: implantação e proxy

## Contexto

O backend precisa gravar mapfiles no SAF durante a importação. O prefixo
público `/repositorio-server` identifica o backend, que atende a REST em
`/api` e o OAI-PMH em `/oai/request`. O proxy interno troca esse prefixo
pelo contexto `/server` ao encaminhar a requisição.

## Decisão

- manter o bind do SAF de produção com escrita habilitada para a importação;
- montar o arquivo GeoLite2 sem `read_only` no serviço backend;
- enviar `X-Forwarded-Prefix: /repositorio-server` nas requisições ao backend;
- usar o esquema de `DSPACE_PUBLIC_ORIGIN` em `X-Forwarded-Proto` e caminhos
  relativos à origem do navegador nos redirecionamentos de barra final;
- manter a publicação de portas de produção restrita ao proxy interno na porta
  80.

## Implementação

- `docker-compose-prod.yml` define o bind do SAF;
- `docker-compose-rest.yml` define o bind do GeoLite2;
- `proxy/nginx.conf` define as rotas e cabeçalhos encaminhados ao backend;
- `docs/referencia/implantacao.md` e `docs/guias/operacao.md` descrevem o
  comportamento e os cuidados operacionais.

## Consequências e validação

A importação pode persistir mapfiles no SAF montado pelo serviço. O operador
deve preservar as permissões e manter backup do SAF. Validar a composição de
produção, confirmar que somente `dspace-proxy` publica a porta 80 e executar
`nginx -t` na imagem fixada. Verificar `X-Forwarded-Prefix` nas requisições a
`/repositorio-server/` e seguir o
[procedimento de troca de prefixo](../docs/guias/operacao.md#trocar-o-prefixo-público-do-backend)
para atualizar o proxy institucional e os consumidores da API e do OAI-PMH.
