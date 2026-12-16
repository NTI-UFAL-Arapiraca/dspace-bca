# RFC 0035 — Modelos de e-mail em português

- Status: aceita
- Escopo: configuração do backend (REST e CLI)

## Contexto

Os 32 modelos de e-mail do DSpace 10.1 estão em inglês e assinam como
“The DSpace Team” ou pelo nome do repositório em inglês. Autores, pessoas que
pedem cópia, depositantes e revisores recebem essas mensagens. O DSpace 10.1
envia o corpo sempre em `text/plain`, então mensagens em HTML exigiriam
código Java e imagem própria do backend.

## Decisão

- Traduzir todos os modelos para pt-BR em `backend/config/emails/`, mantendo
  texto puro, a lógica Velocity e os mesmos parâmetros de cada modelo
  oficial. Os textos tratam por “você”, dizem o que aconteceu e o que fazer,
  e assinam como “Equipe do” seguido de `dspace.name`.
- Montar o diretório inteiro, somente leitura, em `/dspace/config/emails`
  nos serviços `dspace` (`docker-compose-rest.yml`) e CLI (`cli.yml`).
- Não adotar e-mails em HTML agora. A proposta visual fica guardada em
  `docs/propostas/emails-html/` para uma decisão futura.

## Consequências operacionais

- Recriar o serviço `dspace` carrega os novos modelos. Não há mudança de
  imagem, banco ou índice.
- O mount esconde os modelos oficiais. Ao atualizar o DSpace, compare a
  lista e os parâmetros de `/dspace/config/emails` da nova imagem; um modelo
  novo sem tradução aqui faz o envio dele falhar.
- As seções de itens de `subscriptions_content` são geradas pelo código e
  seguem com os rótulos oficiais.

## Arquivos

- `backend/config/emails/` (32 modelos).
- `docker-compose-rest.yml` e `cli.yml` (mount).
- `docs/referencia/emails.md`, `docs/guias/operacao.md` e
  `docs/propostas/emails-html/`.

## Validação

Renderizar cada modelo no backend com o servidor de e-mail desativado e
conferir assunto e corpo no log, além de validar o Compose de produção. Um
envio real por SMTP depende das credenciais de produção.
