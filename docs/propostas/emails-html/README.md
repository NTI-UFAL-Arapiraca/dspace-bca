# Proposta: e-mails em HTML

Status: proposta, não implementada. Os modelos em uso são os de texto puro em
`backend/config/emails/` ([referência](../../referencia/emails.md)).

Estas páginas guardam a proposta visual de e-mails no sistema Folha de Rosto
([RFC 0026](../../../rfc/0026-sistema-visual-folha-de-rosto.md)), feita em
dezembro de 2026 no canvas
[Modelos de e-mail — Repositório UFAL Arapiraca](https://claude.ai/artifact/7Uc8sN47uRmnhCagQCNr6a).
Abra qualquer arquivo `.html` no navegador para ver a mensagem com dados de
exemplo. Nomes, títulos, endereços e links são fictícios.

## Arquivos

Cada arquivo tem o nome do modelo do DSpace que ele substituiria.

| Arquivo | Mensagem |
| --- | --- |
| `request_item.author.html` | Pedido de cópia enviado à autoria. |
| `request_item.granted_token.html` | Cópia liberada por link temporário. |
| `request_item.rejected.html` | Pedido de cópia não atendido. |
| `submit_task.html` | Nova tarefa de revisão. |
| `submit_archive.html` | Depósito publicado. |
| `submit_reject.html` | Depósito devolvido para ajustes. |
| `change_password.html` | Redefinição de senha. |
| `subscriptions_content.html` | Novidades das assinaturas. |
| `export_success.html` | Exportação pronta. |
| `internal_error.html` | Erro interno, variante operacional para a administração. |
| `feedback.html` | Mensagem do formulário de contato. |
| `brasao-ufal.png` | Brasão em PNG, gerado de `frontend/themes/custom/assets/images/brasao-ufal.svg`. |

Os demais modelos herdariam a mesma moldura: cabeçalho com brasão e nome do
repositório, rótulo do tipo com o filete vermelho, título em serifa, corpo,
uma única ação e rodapé com o motivo do envio e o contato do atendimento.

## O que falta para usar

As páginas são referência visual, não modelos prontos para envio:

1. **Envio em HTML.** O DSpace 10.1 só envia `text/plain`. É preciso estender
   `org.dspace.core.Email` para montar `multipart/alternative` (HTML e o texto
   de `backend/config/emails/`) e passar a usar uma imagem própria do backend.
   A decisão exige RFC.
2. **Marcação para clientes de e-mail.** O layout usa `flex` e CSS no
   `<head>`. Para Gmail e Outlook, converta em tabelas de 600 px com CSS
   inline e sem fontes remotas obrigatórias (Georgia e fonte do sistema).
3. **Parâmetros reais.** Troque os dados de exemplo por `${params[N]}` do
   modelo correspondente. Alguns blocos usam dados que o DSpace não envia
   hoje: a lista em cartões de `subscriptions_content` exige trocar o gerador
   de conteúdo das assinaturas.
4. **Brasão.** Sirva o PNG por uma URL pública e estável do próprio
   repositório; anexos embutidos e SVG não são exibidos por todos os clientes.
