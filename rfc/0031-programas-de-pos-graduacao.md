# RFC 0031 — Programas de pós-graduação e código CAPES

- Status: aceita
- Escopo: metadados do trabalho, formulário, interface e migração

O trabalho pode ter o nome oficial do programa em `local.program.name` e o
código CAPES em `local.program.capes`. Ambos são opcionais e editáveis em
**Dados acadêmicos**. O código identifica o programa na Sucupira. A página
do trabalho mostra o nome quando cadastrado e monta o link oficial a partir
de um código no formato esperado. O gerador de referências usa o nome do
programa nos modelos acadêmicos.

O projeto irmão `dspace-migration` associa dissertações de mestrado a
programas quando o curso de origem consta na lista de correspondências
confirmadas. A mesma lista permite completar metadados vazios nos itens já
importados, preservando valores preenchidos. Consulte o
[guia da migração](../../dspace-migration/docs/guias/migracao.md#programas-de-pós-graduação-e-sucupira).

## Implantação e validação

Registre os campos com o carregador de registros antes de importar os SAFs
atualizados, recarregue o backend para ativar o formulário e publique a nova
imagem Angular. Valide a inscrição dos campos, a edição em **Dados acadêmicos**,
o link de um item com código e o preenchimento em lote por simulação.

- Backend: `backend/config/registries/academic-metadata.xml`,
  `backend/config/submission-forms.xml` e `tests/test_academic_setup.py`.
- Tema: `work-graduate-program.component.ts`, `sucupira.ts` e
  `tests/frontend/sucupira.test.mjs`.
