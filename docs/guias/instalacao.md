# Instalação

Este guia prepara o DSpace para uso local ou em produção. Execute um comando
por vez, na raiz de `dspace-bca`. Para migrar ou remigrar o acervo, comece pelo
[roteiro da migração](../../../dspace-migration/docs/guias/migracao.md) e
volte aqui na etapa de preparação do destino.

**Ambientes.** Local usa o projeto `d10dev` (`.env.development`,
`docker-compose-rest.yml` + `docker-compose-dev.yml`); produção usa `d10`
(`.env`, `dist` + `rest` + `prod`). Nos passos comuns, rode só o comando do
ambiente escolhido.

## Local

Requer Docker Compose 2.24.4 ou posterior, um arquivo GeoLite2 City e as
portas 4000 e 8080 livres.

```bash
cp .env.development.example .env.development   # só se ainda não existir
```

Preencha `POSTGRES_PASSWORD`, `GEOLITE2_CITY_DB_PATH` e
`DSPACE_SAF_HOST_DIR` (crie a pasta antes). Confira se a rede
`172.27.0.0/24` não conflita com redes do host ou VPN.

```bash
docker compose --env-file .env.development -p d10dev \
  -f docker-compose-rest.yml -f docker-compose-dev.yml up -d --build
```

A primeira compilação da interface leva alguns minutos. Verifique:

```bash
docker compose --env-file .env.development -p d10dev \
  -f docker-compose-rest.yml -f docker-compose-dev.yml ps
docker compose --env-file .env.development -p d10dev \
  -f docker-compose-rest.yml -f docker-compose-dev.yml logs --tail=80 dspace
curl --fail http://localhost:8080/server/api
```

Com a API respondendo, abra `http://localhost:4000/` e siga para
[Metadados e administrador](#metadados-e-administrador).

Para encerrar preservando os dados:

```bash
docker compose --env-file .env.development -p d10dev \
  -f docker-compose-rest.yml -f docker-compose-dev.yml down
```

### Reinicializar um destino local descartável

Para começar de um banco vazio, confirme que os dados de `d10dev` podem ser
descartados. O comando abaixo apaga o PostgreSQL, o assetstore, o Solr e o
volume de sitemaps **do projeto local**.

```bash
docker compose --env-file .env.development -p d10dev \
  -f docker-compose-rest.yml -f docker-compose-dev.yml down --volumes
```

O SAF está em uma pasta do host e fica preservado. Use uma pasta nova para
o próximo lote e atualize `DSPACE_SAF_HOST_DIR` antes de
[subir o DSpace local](#local). Registre os metadados, recrie o administrador
e prepare a coleção Pessoas novamente. O script de preparação registra o
novo UUID. O PostgreSQL legado pertence ao projeto `biblioteca-migracao` e
pode ser reutilizado.

## Produção

Execute no servidor. A interface usa a imagem compilada pelo GitHub Actions e
publicada no GHCR.

Antes:

- [ ] Porta 80 livre para o proxy interno; proxy institucional com TLS
      encaminhando `/repositorio/` e `/repositorio-server/`.
- [ ] Pasta SAF e arquivo GeoLite2 City existentes no servidor.
- [ ] Rede `172.23.0.0/24` sem conflito com o host ou VPN.
- [ ] Backup consistente de banco e assetstore, com restauração testada, se
      já houver dados.
- [ ] Relações virtuais entre entidades, se existirem, com conversão
      planejada. Um banco migrado pelo DSpace 11 exige backup compatível para
      voltar ao 10.

### 1. Publicar a interface e atualizar o checkout

Faça commit e push pelo fluxo habitual e aguarde **Build and publish Angular
image** concluir no GitHub Actions. No servidor:

```bash
git pull --ff-only
```

### 2. Configurar o ambiente

Somente numa instalação nova, sem `.env`:

```bash
cp .env.production.example .env && chmod 600 .env
```

Edite senhas, caminhos, SMTP e URLs públicas, sem sobrescrever senhas
existentes com os valores do exemplo. Para SMTP autenticado, preencha
`DSPACE_MAIL_USERNAME`, `DSPACE_MAIL_PASSWORD`, `DSPACE_MAIL_PORT` e, se o
provedor exigir TLS, `DSPACE_MAIL_EXTRAPROPERTIES` no `.env`.
Ao alterar esses valores numa instalação existente, recrie o serviço `dspace`.
Mantenha:

```dotenv
DSPACE_ANGULAR_IMAGE=ghcr.io/nti-ufal-arapiraca/dspace-bca-angular
DSPACE_ANGULAR_TAG=dspace-10.1
```

Use o domínio real em `DSPACE_PUBLIC_ORIGIN`, `DSPACE_UI_URL`,
`DSPACE_SERVER_URL` e `DSPACE_REST_HOST`; a interface usa `/repositorio` e o
backend `/repositorio-server`. Significados na
[referência de URLs](../referencia/implantacao.md#urls-públicas-e-proxy-institucional).

### 3. Validar, baixar as imagens e iniciar

```bash
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  config --quiet

docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  pull dspace dspace-angular dspacedb dspacesolr dspace-proxy

docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  up -d --no-build
```

### 4. Conferir serviços e rotas

```bash
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml ps

docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  logs --tail=80 dspace dspace-angular dspace-proxy

curl --fail -H 'Host: repo.interno.example.org' \
  http://localhost:80/repositorio-server/api
```

Troque o domínio ilustrativo e confira se `dspaceUI`, `dspaceServer` e
`_links.self.href` usam as URLs públicas configuradas. Teste a interface e a API
pelo proxy institucional. Somente o proxy deve publicar a porta 80.

## Metadados e administrador

Comum aos dois ambientes. Registre os metadados acadêmicos **antes** de criar
o administrador: os formulários de conta usam campos como
`dc.contributor.coadvisor`, que precisam existir no registro do banco.

```bash
# local
docker compose --env-file .env.development -p d10dev \
  -f docker-compose-rest.yml -f docker-compose-dev.yml \
  exec dspace /dspace/bin/dspace registry-loader \
  -m /dspace/config/registries/academic-metadata.xml
# produção
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  exec dspace /dspace/bin/dspace registry-loader \
  -m /dspace/config/registries/academic-metadata.xml
```

O comando pode ser repetido; campos existentes são reutilizados, sem
alterar metadados dos itens (mas suas notas de escopo não são atualizadas:
revise-as pela administração). Este registro é a única fonte dos campos que
o `dspace-migration` escreve
([significado de cada campo](../../../dspace-migration/docs/referencia/metadados-customizados.md)).
Se o administrador já existe e um campo não estiver registrado, rode-o antes
de continuar.

O cadastro público está desativado. Em destino novo, crie a conta
administrativa pela CLI:

```bash
# local
docker compose --env-file .env.development -p d10dev \
  -f docker-compose-rest.yml -f docker-compose-dev.yml \
  exec dspace /dspace/bin/dspace create-administrator
# produção
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  exec dspace /dspace/bin/dspace create-administrator
```

Se passar o idioma explicitamente em `create-administrator`, use
`-c pt-BR` para português do Brasil. A variante `pt_BR` faz o navegador
bloquear requisições da sessão autenticada por CORS. Depois do login,
confira se a página inicial e a busca de trabalhos carregam.

Em produção, teste também upload e envio de e-mail. Para a migração, guarde
e-mail e senha da conta administrativa no `.env` de `dspace-migration`
(`DSPACE_API_USER`, `DSPACE_API_PASSWORD`).

## Coleção Pessoas

Registra campos e autoridades e cria a coleção bibliográfica `Person`. Não
importa trabalhos nem cria contas.

Requer `uv` e `dspace-migration` com sua
[preparação](../../../dspace-migration/docs/guias/migracao.md#preparação)
concluída. No `.env` da migração, confira `DSPACE_API_URL`,
`DSPACE_API_USER` e `DSPACE_API_PASSWORD` do destino escolhido. Deixe
`DSPACE_PERSON_COLLECTION_UUID` vazio na primeira preparação ou após
reinicializar o banco local. Para reutilizar uma coleção, informe o UUID da
coleção Person existente no mesmo destino.

```bash
# local
bash scripts/prepare-academic.sh --development --project-name d10dev \
  --env-file .env.development --migration-env-file ../dspace-migration/.env
# produção
bash scripts/prepare-academic.sh --project-name d10 \
  --env-file .env --migration-env-file ../dspace-migration/.env
```

O script espera os dois projetos lado a lado. Em outro caminho, informe
`--migration-dir` (ou `DSPACE_MIGRATION_DIR`):

```bash
bash scripts/prepare-academic.sh --project-name d10 \
  --env-file .env --migration-dir /srv/dspace-migration \
  --migration-env-file /srv/dspace-migration/.env
```

Confira `DSPACE_PERSON_COLLECTION_UUID` no `.env` da migração e a coleção
Pessoas na administração. Repetir a preparação reutiliza a coleção.

Reinicie o backend para renovar o cache dos formulários e aguarde a API:

```bash
# local
docker compose --env-file .env.development -p d10dev \
  -f docker-compose-rest.yml -f docker-compose-dev.yml \
  restart dspace
# produção
docker compose --env-file .env -p d10 \
  -f docker-compose-dist.yml -f docker-compose-rest.yml -f docker-compose-prod.yml \
  restart dspace
```

Na migração, siga para a
[conferência da montagem do SAF](operacao.md#importar-um-lote-escrita-no-saf).
Campos, plugins e entidades: [modelo acadêmico](../referencia/modelo-academico.md).
Atualizações e verificação: [operação](operacao.md).

## Nível das coleções

A página “Cursos e coleções” agrupa cada coleção pelo nível do curso. Depois
de criar ou importar as coleções, preencha o nível das que vieram do legado.
O script usa as mesmas credenciais da seção anterior e, sem `--apply`, apenas
mostra o que faria. Confira `DSPACE_API_URL` no `.env` da migração: é ele que
define se o destino é local ou produção.

```bash
uv run --project ../dspace-migration python scripts/prepare_collection_levels.py \
  --env-file ../dspace-migration/.env
uv run --project ../dspace-migration python scripts/prepare_collection_levels.py \
  --env-file ../dspace-migration/.env --apply
```

Valores já preenchidos são mantidos, e nomes não reconhecidos ficam sem nível.
Em coleções novas, escolha o **Nível do curso** no formulário da coleção.

## Dados do curso nas referências

As referências geradas usam o grau, o nome do curso, a instituição e a cidade
cadastrados na coleção. A planilha `scripts/citacao-colecoes.csv`, separada por
ponto e vírgula, traz a proposta para as coleções migradas. Peça à Biblioteca
que a confira, em especial as linhas com `observacao`, antes de gravar.

Registre os campos com o `registry-loader` ([metadados](#metadados-e-administrador))
e confira `DSPACE_API_URL` no `.env` da migração, que define o destino. Sem
`--apply`, o script apenas mostra o que faria.

```bash
uv run --project ../dspace-migration python scripts/prepare_collection_citations.py \
  --env-file ../dspace-migration/.env
uv run --project ../dspace-migration python scripts/prepare_collection_citations.py \
  --env-file ../dspace-migration/.env --apply
```

Valores já preenchidos são mantidos; os diferentes da planilha aparecem como
`diverge`. Células vazias são ignoradas. Depois da carga, ou em coleções novas,
edite os campos no formulário da coleção.

## Programa de pós-graduação da coleção

No formulário de edição da coleção, preencha **Programa de pós-graduação** e
**Código CAPES do programa**. Depois de salvar, abra um trabalho da coleção
e confira o nome e o link para a Plataforma Sucupira em **Dados acadêmicos**.
Para preencher coleções existentes com os dados confirmados do legado,
consulte o [guia de migração](../../../dspace-migration/docs/guias/migracao.md#programas-de-pós-graduação-e-sucupira).
