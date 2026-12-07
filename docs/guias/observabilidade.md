# Observabilidade

O projeto `observabilidade` do Campus Arapiraca concentra a coleta e a
visualização. Seu Blackbox Exporter acessa o HTTPS do repositório pelo proxy
institucional. Os contêineres do DSpace usam a rede Docker da implantação.

## Disponibilidade no Prometheus

No projeto `observabilidade`, copie o modelo
`prometheus-targets/institutional/dspace-bca.yml.example` para
`prometheus-targets/institutional/dspace-bca.yml`. Defina as URLs públicas
correspondentes a `${DSPACE_UI_URL}/`, `${DSPACE_SERVER_URL}/api` e
`${DSPACE_SERVER_URL}/actuator/health`. Use um hostname que o coletor consiga
resolver e um certificado que ele consiga validar.

Na raiz de `observabilidade`, inicie o exporter e recarregue a configuração do
Prometheus.

```bash
docker compose up -d blackbox-exporter prometheus
docker compose restart prometheus
```

O job `dspace_bca_probe` identifica os alvos pelos valores `ui`, `api` e
`backend_health` do rótulo `check`. O Actuator pode responder HTTP 200 quando
o DSpace está indisponível. A sonda também lê o campo `status` do JSON.
`UP_WITH_ISSUES` é tratado como falha da sonda de saúde e deve ser
diagnosticado junto com o resultado das sondas da UI e da API.

Use estas consultas na interface do Prometheus.

| Consulta | Sinal |
| --- | --- |
| `up{job="dspace_bca_probe"}` | O Prometheus conseguiu coletar o resultado da sonda. |
| `probe_success{job="dspace_bca_probe"}` | A URL passou nas verificações de HTTPS, HTTP e conteúdo. |
| `probe_duration_seconds{job="dspace_bca_probe"}` | Tempo da sonda em segundos. |
| `(probe_ssl_earliest_cert_expiry{job="dspace_bca_probe"} - time()) / 86400` | Dias restantes no certificado. |

## Logs do proxy

O log de acesso do Nginx interno usa JSON, uma linha por requisição registrada.
O campo `route` classifica a requisição como `ui`, `api` ou `other`.
`request_time_seconds` mede a requisição completa. Os campos
`upstream_status` e `upstream_response_time_seconds` são strings do Nginx,
pois podem conter mais de um resultado ou `-` na ausência de upstream.
O formato omite IP, URL, parâmetros, cookies e outros cabeçalhos da requisição.
O log de erros continua com o formato do Nginx.

Ao aplicar a alteração no host do DSpace, recrie o proxy para carregar a
configuração montada e confira a saída.

```bash
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  up -d --no-deps --force-recreate dspace-proxy

docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  logs --tail 50 dspace-proxy
```

O JSON está pronto para um coletor do host encaminhar ao Elastic. O envio de
logs, as métricas internas de PostgreSQL e Solr e o APM dependem de configuração
adicional de coleta.
