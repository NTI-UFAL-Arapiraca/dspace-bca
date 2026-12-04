# RFC 0010 — Nome público do repositório

- Status: aceita
- Escopo: backend e identificação pública

## Contexto

O Compose oficial usava `DSpace Started with Docker Compose` como valor de
`dspace.name`. A API REST publica esse valor e o frontend o insere em textos
como “Estatísticas para DSpace Started with Docker Compose”, expondo um
placeholder técnico aos usuários.

## Decisão

Configurar `dspace.name` como `Repositório Digital da UFAL — Campus
Arapiraca` por padrão e permitir sua substituição pela variável `DSPACE_NAME`.
O backend usa esse nome para informações institucionais e estatísticas. Os
catálogos Angular localizam a marca e os títulos das páginas e abas, com a
identificação da UFAL.

Ao lado do brasão, o cabeçalho mostra a marca localizada na primeira linha e
o nome da biblioteca na segunda, conforme os catálogos do tema
(`repository.brand` e `repository.header.unit`).

## Implementação

- `docker-compose-rest.yml` e os exemplos `.env.development.example` e
  `.env.production.example`;
- `frontend/themes/custom/assets/i18n/`;
- `frontend/themes/custom/assets/site.webmanifest` e
  `frontend/overrides/privacy-content.component.html`;
- `docs/referencia/implantacao.md` e `frontend/themes/custom/README.md`.

## Consequências e validação

Recrie o contêiner `dspace` para aplicar o nome do backend. A raiz da API
REST deve retornar `"dspaceName": "Repositório Digital da UFAL — Campus Arapiraca"`.
Reconstrua a imagem Angular para atualizar a marca, os títulos, o manifesto e
o aviso de privacidade.
