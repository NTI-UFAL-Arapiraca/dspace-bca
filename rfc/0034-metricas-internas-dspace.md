# RFC 0034 — Métricas internas do DSpace

- Status: implementada na branch de observabilidade
- Escopo: proxy, exporters, PostgreSQL, Solr e host Docker

O Prometheus institucional fica em uma VM distinta. Ele coleta os exporters
pela origem HTTPS do repositório, nas quatro rotas de
`/repositorio-metrics/`. O proxy institucional restringe a origem e termina
TLS. O proxy do DSpace autentica o scrape com uma credencial técnica, fixa o
upstream e sua URI, e descarta os cabeçalhos e argumentos da requisição.

O overlay `docker-compose-observability.yml` ativa os exporters e inclui
as rotas no Nginx. No Compose padrão, o prefixo responde 404. Em produção,
a porta 80 do proxy interno continua sendo a única publicação no host.
O PostgreSQL usa uma conta com `pg_monitor`. O exporter que acompanha a
imagem Solr consulta apenas métricas operacionais. O exporter do host coleta
sinais de CPU, memória e disco. O cAdvisor usa as interfaces de runtime do
host para identificar os contêineres, com rótulos de projeto e serviço Compose.

O overlay separado `docker-compose-apm.yml` envia traces do backend REST e
dos workers Node SSR à ingestão institucional autenticada. A ativação requer
TLS e credencial de ingestão. Corpos e cabeçalhos HTTP ficam fora da coleta.

A implantação coordena o encaminhamento no proxy institucional e os alvos
no repositório `observabilidade`. O [guia operacional](../docs/guias/observabilidade.md)
registra os segredos externos, permissões e verificações de coleta.
