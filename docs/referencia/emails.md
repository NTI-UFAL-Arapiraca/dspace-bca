# E-mails do repositório

O backend envia e-mails a partir de modelos Velocity guardados em
`/dspace/config/emails`. O projeto mantém em `backend/config/emails/` a
tradução para pt-BR dos 32 modelos do DSpace 10.1
([RFC 0035](../../rfc/0035-modelos-de-email-em-portugues.md)). Os serviços
`dspace` e CLI montam o diretório inteiro, somente leitura, no lugar do
oficial.

## Formato

Cada arquivo é um modelo Velocity em texto puro, em UTF-8:

- linhas que começam com `##` são comentários e documentam os parâmetros;
- `#set($subject = "…")` define o assunto;
- `${params[N]}` são os valores que o código do DSpace passa ao modelo,
  na ordem documentada no cabeçalho de cada arquivo;
- `${config.get('…')}` lê só as propriedades liberadas em
  `message.templates.allowed-config` (`dspace.name`, `dspace.shortname`,
  `dspace.ui.url`, `mail.helpdesk`, `mail.message.helpdesk.telephone`,
  `mail.admin`, `mail.admin.name`).

O assunto e a assinatura usam `dspace.name`, definido pela variável
`DSPACE_NAME` do Compose. O charset vem de `mail.charset` (UTF-8 por padrão),
então os modelos não precisam de `#set($charset)`.

## Limites do DSpace 10.1

- O corpo sai sempre como `text/plain`. `org.dspace.core.Email` chama
  `setText` depois de aplicar os cabeçalhos do modelo; um `Content-Type`
  definido no modelo é sobrescrito. Mensagens em HTML exigem estender essa
  classe e usar uma imagem própria do backend. A proposta visual está em
  [`docs/propostas/emails-html/`](../propostas/emails-html/README.md).
- Os modelos recebem apenas os parâmetros que o código envia. Por exemplo,
  `submit_archive` recebe título, coleção e handle, sem o nome de quem
  depositou. Mudar o texto não acrescenta dados.
- Em `subscriptions_content`, as seções com os itens são montadas pelo código
  do DSpace e continuam com os rótulos do gerador oficial.

## Modelos

| Modelo | Quem recebe | Quando |
| --- | --- | --- |
| `request_item.author` | Autoria ou depositante | Um visitante pede cópia de arquivo restrito. |
| `request_item.granted`, `request_item.granted_token` | Quem pediu a cópia | O pedido é aceito (arquivo em anexo ou link temporário). |
| `request_item.rejected` | Quem pediu a cópia | O pedido é recusado. |
| `request_item.admin` | Administração | Quem aprovou pede acesso aberto ao arquivo. |
| `submit_task` | Grupo de revisão | Um depósito entra no fluxo de revisão. |
| `submit_archive` | Depositante | O depósito é aprovado e publicado. |
| `submit_reject` | Depositante | O depósito é devolvido com justificativa. |
| `flowtask_notify` | Configurado na curadoria | Uma tarefa de curadoria roda no fluxo. |
| `batch_import_success`, `batch_import_error` | Quem importou | Importação em lote pela interface termina ou falha. |
| `change_password` | Dono da conta | Pedido de redefinição de senha. |
| `register`, `welcome`, `registration_notify` | Nova conta / administração | Cadastro por e-mail; desligado pela RFC 0021. |
| `orcid`, `validation_orcid` | Nova conta | Cadastro pelo login ORCID. |
| `subscriptions_content` | Assinantes | Resumo periódico de itens novos. |
| `export_success`, `export_error` | Quem exportou | Exportação de itens pronta ou com falha. |
| `feedback` | `feedback.recipient` | Formulário de contato do site. |
| `internal_error` | `mail.admin` | Erro interno no servidor. |
| `healthcheck` | Endereço do `-e` | Comando `healthcheck`. |
| `harvesting_error` | `mail.admin` | Falha na coleta de uma coleção. |
| `doi_maintenance_error` | Configurado no DOI | Falha no registro de DOI. |
| `qaevent_admin_notification` | Administração | Pedido de retirada ou reinclusão via QA. |
| `coar_notify_*` (6) | Depositante | Avisos de serviços COAR Notify. |

## Alterar um modelo

Edite o arquivo em `backend/config/emails/`, mantendo o cabeçalho de
parâmetros e os mesmos `${params[N]}`. Recrie o serviço `dspace` para
recarregar; a CLI lê o diretório a cada execução. Para conferir um modelo,
use o procedimento de [Operação](../guias/operacao.md#testar-modelos-de-e-mail).

## Atualizar o DSpace

O mount substitui o diretório oficial por inteiro. Um modelo novo de uma
versão futura não aparece até ser traduzido aqui; sem ele, o envio falha.
Antes de trocar a imagem, compare a lista e os parâmetros:

```bash
docker run --rm dspace/dspace:<nova-versão> ls /dspace/config/emails
```

Traduza os modelos novos e revise os cabeçalhos dos que mudaram de parâmetros.
