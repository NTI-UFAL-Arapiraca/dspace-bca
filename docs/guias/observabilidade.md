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

## Métricas internas para o Prometheus

O overlay de produção `docker-compose-observability.yml` ativa os exporters na
rede do DSpace e quatro rotas autenticadas no proxy. Use os caminhos abaixo
na origem institucional, como `https://repo.interno.example.org`.

| Caminho | Sinais |
| --- | --- |
| `/repositorio-metrics/postgresql` | Conexões, transações, locks e I/O do PostgreSQL. Verifique `pg_up`. |
| `/repositorio-metrics/solr` | Heap, contagens por core e handler de busca e tamanho dos índices. |
| `/repositorio-metrics/host` | CPU, memória, load average, I/O e utilização dos sistemas de arquivos do host. |
| `/repositorio-metrics/containers` | CPU, memória, rede e I/O por contêiner, com rótulos de projeto e serviço Compose. |

### Preparar arquivos e banco

Crie os dois arquivos de segredo fora do Git. Defina seus caminhos absolutos
no `.env`. Use senhas diferentes para o scrape e para o PostgreSQL.

- `DSPACE_METRICS_HTPASSWD_FILE` aponta para um arquivo htpasswd com o usuário
  `prometheus`. Use `htpasswd -cB /srv/dspace/secrets/metrics.htpasswd prometheus`
  ao criar um arquivo novo e omita `-c` ao atualizar. Garanta leitura pelo
  usuário `nginx` (UID 101 na imagem fixada).
- `DSPACE_METRICS_PG_PASSWORD_FILE` aponta para um arquivo com apenas a senha
  da conta `dspace_monitor`. Garanta leitura pelo UID 65534 do exporter.
  O Compose usa os arquivos do host como secrets e mantém as permissões
  do arquivo de origem.

Em um host com Docker Linux, o cAdvisor lê cgroups, o socket Docker e o socket
containerd. Ajuste `DSPACE_METRICS_CONTAINERD_SOCKET` se o socket do runtime
estiver fora de `/run/containerd/containerd.sock`. O acesso ao socket do runtime
tem privilégios sobre o host, inclusive quando o bind é somente leitura.
A rota serve dados dos contêineres desse host. Os rótulos
`container_label_com_docker_compose_project` e
`container_label_com_docker_compose_service` permitem que o Prometheus limite
a retenção ao projeto desejado.

No banco já inicializado, abra uma sessão de administração do PostgreSQL.

```bash
docker compose --env-file .env -p d10 \
  -f docker-compose-rest.yml exec dspacedb psql -U dspace -d dspace
```

Na primeira ativação, crie a conta de monitoramento e defina sua senha
interativamente com o mesmo valor armazenado no arquivo do exporter.

```sql
CREATE ROLE dspace_monitor LOGIN;
GRANT CONNECT ON DATABASE dspace TO dspace_monitor;
GRANT pg_monitor TO dspace_monitor;
\password dspace_monitor
```

### Encaminhar HTTPS institucional

No host virtual TLS do proxy institucional, encaminhe o prefixo
`/repositorio-metrics/` somente para a VM de monitoramento. Substitua
`192.0.2.10` pelo IP de origem verificado da conexão e o nome ilustrativo
pelo DNS interno do host DSpace. Use o IP observado pelo proxy ou recebido
de um proxy confiável e configurado para fornecer esse IP.

```nginx
location ^~ /repositorio-metrics/ {
    allow 192.0.2.10;
    deny all;
    proxy_pass http://dspace-host.interno.example.org:80;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header Authorization $http_authorization;
}
```

Restrinja o acesso à porta HTTP do host DSpace ao proxy institucional na rede
entre servidores. O Prometheus usa TLS e Basic Auth até o proxy institucional.
O DSpace valida a credencial e a remove antes de encaminhar a requisição ao
exporter. Os exporters, o banco e o Solr ficam na rede Docker.

### Ativar e verificar

```bash
dspace_metrics=(
  docker compose --env-file .env -p d10
  -f docker-compose-dist.yml -f docker-compose-rest.yml
  -f docker-compose-prod.yml -f docker-compose-observability.yml
)
"${dspace_metrics[@]}" config --quiet
"${dspace_metrics[@]}" up -d dspace-proxy dspace-postgres-exporter \
  dspace-solr-exporter dspace-node-exporter dspace-cadvisor
```

Na VM de monitoramento, confirme HTTP 401 sem credencial e a coleta autenticada.
O `curl` solicita a senha de `prometheus` sem gravá-la no comando.

```bash
curl -sS -o /dev/null -w '%{http_code}\n' \
  https://repo.interno.example.org/repositorio-metrics/postgresql
curl -fsS --user prometheus \
  https://repo.interno.example.org/repositorio-metrics/postgresql
```

Configure os quatro alvos HTTPS no projeto `observabilidade`. Em **Targets**,
confirme os scrapes e acompanhe `pg_up` para distinguir sucesso da coleta HTTP
de sucesso da conexão com o banco.

## Elastic APM para REST e SSR

O overlay `docker-compose-apm.yml` instrumenta a aplicação REST Java e os
workers Node do Angular SSR. Os serviços `dspace-bca-rest` e `dspace-bca-ssr`
enviam telemetria por HTTPS à VM central. A configuração desativa a captura
de corpos e cabeçalhos e amostra 10% das transações por padrão.

Prepare uma rota HTTPS restrita na stack central com certificado confiável
para os agentes e autenticação por token. Configure a mesma credencial no
receptor dedicado ao tráfego do DSpace. A configuração que já existe no
projeto `observabilidade` tem uma rota `/apm`, mas ainda não exige token
dos agentes. A validação de credenciais deve ser coordenada com as aplicações
que já usam essa rota. Restrinja o acesso aos traces, que ainda podem conter
URLs, parâmetros e detalhes de falhas.

Prepare e monte os artefatos fora do Git.

| Variável | Valor |
| --- | --- |
| `DSPACE_APM_SERVER_URL` | Base HTTPS da ingestão, por exemplo `https://observabilidade.interno.example.org/apm`. |
| `DSPACE_APM_JAVA_AGENT_FILE` | Caminho absoluto do arquivo `elastic-apm-agent-1.57.2.jar` da distribuição oficial. |
| `DSPACE_APM_NODE_AGENT_DIR` | Diretório absoluto que contém `node_modules/elastic-apm-node`. Instale `elastic-apm-node@4.19.0` com Node compatível com a imagem SSR. |
| `DSPACE_APM_TOKEN_FILE` | Arquivo que contém apenas o token de ingestão. Garanta leitura por ambos os processos, incluindo o Node com UID 1000. |
| `DSPACE_APM_SAMPLE_RATE` | Fração entre 0 e 1, com padrão `0.1`. |
| `DSPACE_APM_ENVIRONMENT` | Ambiente informado ao Elastic, com padrão `production`. |

Recrie os serviços usando os três Compose de produção e o overlay APM.
Inclua também o overlay de métricas quando ele estiver ativo.

```bash
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  -f docker-compose-apm.yml up -d --no-build --force-recreate dspace dspace-angular
```

Depois de acessar a UI e a API, confirme a ingestão dos dois serviços no
Kibana em **Applications → Services**. Para desativar o APM, recrie os dois
serviços com a composição usada na implantação sem `docker-compose-apm.yml`.

## Logs do proxy

O log de acesso do Nginx interno usa JSON, uma linha por requisição registrada.
O campo `route` classifica a requisição como `ui`, `api` ou `other`.
`request_time_seconds` mede a requisição completa. Os campos
`upstream_status` e `upstream_response_time_seconds` são strings do Nginx,
pois podem conter mais de um resultado ou `-` na ausência de upstream.
O formato omite IP, URL, parâmetros, cookies e outros cabeçalhos da requisição.
O log de erros continua com o formato do Nginx.

Ao atualizar o formato, recrie o proxy com os overlays ativos na implantação.
O comando abaixo consulta os logs.

```bash
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  logs --tail 50 dspace-proxy
```

O JSON está pronto para um coletor do host encaminhar ao Elastic. O envio de
logs depende da configuração de um coletor.
