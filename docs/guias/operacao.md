# Operação

Tarefas recorrentes depois da [instalação](instalacao.md). Exemplos de
produção (projeto `d10`, raiz de `dspace-bca`, serviços iniciados); no
desenvolvimento use `.env.development`, `-p d10dev` e
`docker-compose-rest.yml` + `docker-compose-dev.yml`.

Se a produção usa os overlays de
[observabilidade](observabilidade.md), mantenha
`-f docker-compose-observability.yml` e/ou `-f docker-compose-apm.yml` nos
comandos que recriam serviços, de acordo com os overlays ativos.

## Atualizar

Mudanças no tema, componentes, patches ou `frontend/overrides/robots.txt.ejs`
exigem nova imagem: faça push e aguarde o workflow. Depois, no servidor:

```bash
git pull --ff-only
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  pull dspace-angular

docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  up -d --no-build --force-recreate dspace dspace-angular
```

| Mudança | Recriar |
| --- | --- |
| Só o YAML da interface | `dspace-angular` |
| Configuração do backend, modelos de e-mail ou arquivo GeoLite2 | `dspace` |
| Patches ou `frontend/overrides/` (local) | `up -d --build` |

### Trocar o prefixo público do backend

Na implantação de `/repositorio-server`, atualize o caminho no proxy
institucional e defina `DSPACE_SERVER_URL` no `.env` de `dspace-bca` com o
novo prefixo. No `.env` de `dspace-migration`, ajuste `DSPACE_API_URL`
para terminar em `/repositorio-server/api`. Atualize também os endereços
dos coletores OAI-PMH e das sondas que usam o backend.

Na mesma janela, recrie os três serviços para carregar o novo prefixo:

```bash
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  up -d --no-build --force-recreate dspace dspace-angular dspace-proxy
```

Após a API voltar, confira o login na interface e execute os passos de
[reindexação](#reindexar) e [verificação](#verificação).

## Reindexar

Depois de alterações em lote, restauração ou mudança de URLs públicas,
execute os três comandos do ambiente escolhido. Na migração, faça isso
depois de conferir as permissões e gravar os vínculos.

**Local**

```bash
docker exec d10dev-dspace /dspace/bin/dspace index-discovery -b
docker exec d10dev-dspace /dspace/bin/dspace oai import -c
docker exec d10dev-dspace /dspace/bin/dspace generate-sitemaps
```

**Produção**

```bash
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  exec -T dspace /dspace/bin/dspace index-discovery -b

docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  exec -T dspace /dspace/bin/dspace oai import -c

docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  exec -T dspace /dspace/bin/dspace generate-sitemaps
```

Para atualizar o OAI sem limpar o índice, omita `-c`.

Normalizar idiomas de resumos legados, só quando aplicável, com backup e o SQL
revisado; depois, reindexe o Discovery:

```bash
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  exec -T dspacedb psql -U dspace -d dspace \
  < backend/sql/normalize_abstract_languages.sql
```

## Importar um lote (escrita no SAF)

Configure `DSPACE_SAF_HOST_DIR` no arquivo de ambiente do destino com o
caminho absoluto do lote. Use esse mesmo caminho em `SAF_BUNDLE_DIR` no
`.env` da migração. A pasta deve existir no host Docker e permitir ao
backend gravar os mapfiles. Os comandos de importação ficam no
[roteiro de migração](../../../dspace-migration/docs/guias/migracao.md#3-criar-as-coleções-e-importar).

### Montagem local

O Compose de desenvolvimento monta o SAF em modo gravável. Se o backend já
estava em execução quando o caminho do lote mudou, recrie apenas o serviço
`dspace` com o comando abaixo para aplicar o novo bind mount.

```bash
docker compose --env-file .env.development -p d10dev \
  -f docker-compose-rest.yml -f docker-compose-dev.yml \
  up -d --no-build --no-deps --force-recreate dspace
```

### Montagem de produção

O Compose de produção deste repositório monta o SAF em modo gravável,
conforme a [RFC 0024](../../rfc/0024-mounts-producao-e-prefixo-rest.md).
Confira a montagem real do servidor. Se ela já estiver gravável e tiver o
caminho do lote, siga para a conferência abaixo. Se apenas o caminho mudou,
[recrie com a composição habitual](#restaurar-a-montagem-de-produção).

Se o ambiente usa uma montagem somente leitura, habilite a escrita durante
a janela de migração. Mantenha os arquivos da composição habitual do
servidor e acrescente `docker-compose-migration.yml` por último. Os comandos
abaixo usam a composição padrão do repositório.

```bash
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  -f docker-compose-migration.yml config --quiet

docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  -f docker-compose-migration.yml up -d --no-build --force-recreate dspace
```

### Conferir a montagem e as permissões

Aguarde a API voltar. Antes da importação, confira o caminho no host, a
escrita no SAF e a proteção de documentos administrativos com os comandos
abaixo.

```bash
dspace_container=d10dev-dspace    # use dspace em produção
docker inspect --format '{{range .Mounts}}{{if eq .Destination "/dspace/saf_bundle"}}{{.Source}} (gravável: {{.RW}}){{end}}{{end}}' "$dspace_container"
docker exec "$dspace_container" sh -ec '
  test -s /dspace/saf_bundle/people.json
  test -s /dspace/saf_bundle/access_policies.json
  test -w /dspace/saf_bundle
'
docker exec "$dspace_container" /dspace/bin/dspace dsprop -p core.authorization.restricted-bundle
```

O caminho exibido deve corresponder ao lote desta execução, com
`gravável: true`. A última consulta deve incluir `ADMINISTRATIVE`. Se a
propriedade estiver ausente, confira os mounts de configuração e a
[RFC 0033](../../rfc/0033-documentos-administrativos-restritos.md) antes de
importar.

### Restaurar a montagem de produção

Use este comando para aplicar um novo caminho do SAF na composição padrão
do repositório ou para voltar a ela depois de usar o overlay.

```bash
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  up -d --no-build --force-recreate dspace
```

Se o servidor usa uma configuração adicional de somente leitura,
mantenha-a ao retirar o overlay de migração. Aguarde a API voltar e repita
o `docker inspect` da montagem para o container `dspace`. Confirme o modo
habitual do servidor. No Compose padrão do repositório, a montagem
continua gravável.

## Verificação

Troque o domínio ilustrativo pelo real:

```bash
curl --fail https://repo.interno.example.org/repositorio/robots.txt
curl --fail https://repo.interno.example.org/repositorio/sitemap_index.xml
curl --fail https://repo.interno.example.org/repositorio/sitemap_index.html
curl --fail 'https://repo.interno.example.org/repositorio-server/oai/request?verb=Identify'
```

- [ ] Título e metadados no HTML de uma página de item (SSR).
- [ ] Busca, idioma dos resumos, login, upload e e-mail.
- [ ] PDF público acessível e PDF embargado protegido, com acesso anônimo.
- [ ] GeoIP em `/repositorio/health` e logs dos serviços sem erros.

**Local.** Abra a interface por `http://localhost:4000`. Para os sitemaps do
ambiente de desenvolvimento, consulte o backend diretamente com os
comandos abaixo.

```bash
curl --fail -D - -o /dev/null \
  -H 'Origin: http://localhost:4000' http://localhost:8080/server/api
curl --fail http://localhost:8080/server/sitemaps/sitemap_index.xml
curl --fail http://localhost:8080/server/sitemaps/sitemap_index.html
curl --fail 'http://localhost:8080/server/oai/request?verb=Identify'
```

A resposta deve conter `Access-Control-Allow-Origin: http://localhost:4000`.
Mantenha `SEO_HEALTH_ENABLED=false` no desenvolvimento; na produção, `true`
depois de confirmar que o backend alcança o domínio público.

## Backup

Banco e assetstore como conjunto consistente, mais `solr_data`, `sitemaps` e
a pasta SAF com seus mapfiles. Os artefatos de cada lote (manifestos,
relatórios) são tratados na
[operação da migração](../../../dspace-migration/docs/guias/operacao.md#backup).
Nunca rode
`docker compose down -v` em produção: apaga volumes.

## Validar mudanças

```bash
docker compose --env-file .env.production.example -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  config --quiet

docker build -t dspace-bca-backend:academic-check -f tests/backend/Dockerfile .
git diff --check
```

Confira que somente o proxy publica a porta 80. Mudanças no Nginx exigem
`nginx -t` na imagem fixada e testes de `/repositorio/` e `/repositorio-server/`.
`config --quiet` não verifica DNS, TLS, SMTP nem permissões nos volumes.
Responsabilidades de cada componente na
[referência de implantação](../referencia/implantacao.md).

## Testar modelos de e-mail

Os modelos de `backend/config/emails/` ([referência](../referencia/emails.md))
podem ser conferidos sem enviar mensagens: o script abaixo renderiza cada um
com parâmetros fictícios e imprime assunto, tipo e corpo. Ele sai com código
1 se algum modelo tiver erro de sintaxe Velocity.

```bash
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  cp tests/backend/render-emails.jsh dspace:/tmp/render-emails.jsh

docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  exec -e mail__P__server__P__disabled=true dspace sh -c \
  'CP=$(ls /dspace/lib/*.jar | tr "\n" ":"); cd /tmp && jshell -R-Ddspace.dir=/dspace --class-path "$CP" /tmp/render-emails.jsh'
```

`mail__P__server__P__disabled=true` vale só para esse processo; o serviço
continua enviando normalmente. No ambiente local, use o projeto e os arquivos
Compose de desenvolvimento. Para um envio real, use `dspace test-email`.

## Conta com senha inicial sem SMTP

Em Administração → Controle de acesso → EPeople → Criar, marque **Definir
senha inicial agora**, preencha **Senha** e **Confirmar senha** (mínimo de
oito caracteres; o servidor pode exigir mais) e mantenha o login habilitado.
A opção não aparece na edição e não redefine senhas existentes.

Se a conta for criada e a senha falhar, a tela mostra e-mail/UUID e permite
tentar de novo para **a mesma conta**; não crie outra. Uma resposta perdida
pode esconder uma senha já gravada: teste o login antes de repetir. Contrato e
limites na [referência de implantação](../referencia/implantacao.md#contas-e-autenticação).

## Diagnóstico

| Situação | Onde conferir |
| --- | --- |
| Propriedade do modelo não encontrada | Backend recriado com os mounts e o novo `rest.cfg`; arquivos legíveis no host. |
| Falha de login na preparação | URL da API, e-mail e senha do administrador no `.env` da migração. |
| Falha em `apply-people`, mapfiles ou handles de um lote | [Retomada da migração](../../../dspace-migration/docs/guias/migracao.md#retomar). |
| Nível de segurança de `person.email` descartado | Confira os níveis permitidos em `metadata-security.cfg` e a regra `metadata.hide.person.email`. Teste na API anônima se o campo fica oculto. |
| Erro de `dc.contributor.coadvisor` ao criar conta | Recrie o backend e rode o `registry-loader` da [instalação](instalacao.md#metadados-e-administrador) antes de criar a conta. |
| Projeto de migração não encontrado | Caminho do `.env`; `--migration-dir` ou `DSPACE_MIGRATION_DIR` apontando para a raiz com `pyproject.toml`. |
| Coleção Pessoas sem tipo | Administração da coleção; selecione `Person` quando adequado e confira o conteúdo. |
| Pessoa não aparece no seletor | Registro Person arquivado, permissões e índice Discovery atualizado. |
| Perfil não mostra orientações | Autoridades aplicadas, reindexação e imagem Angular recompilada. |
| Campos não aparecem em Editar | Backend reiniciado e processo de edição da coleção (o projeto configura o tradicional e o Publication). |
