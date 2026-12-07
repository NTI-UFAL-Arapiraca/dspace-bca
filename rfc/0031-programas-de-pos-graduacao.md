# RFC 0031 — Programas de pós-graduação e código CAPES

- Status: aceita
- Escopo: metadados da coleção, interface dos trabalhos e migração

A coleção proprietária guarda o nome oficial do programa em
`local.program.name` e o código CAPES em `local.program.capes`. Ambos são
opcionais e editáveis no formulário de criação e edição da coleção. Cadastre
esses dados em coleções que representem um único programa. O código identifica
o programa na Sucupira.

A página do trabalho lê esses campos da coleção proprietária, mostra o nome
cadastrado e monta o link oficial a partir de um código válido. As referências
acadêmicas usam o nome da mesma coleção. Ao mover um trabalho para outra
coleção proprietária, a página passa a usar os dados do novo destino. O
mapeamento do item para coleções adicionais não altera essa escolha.

O projeto irmão `dspace-migration` cadastra os dados nas coleções com
correspondência confirmada na Sucupira. Valores divergentes nas coleções
existentes ficam para revisão da Biblioteca. A extração SAF deixa de gravar
esses campos nos itens. Consulte o
[guia da migração](../../dspace-migration/docs/guias/migracao.md#programas-de-pós-graduação-e-sucupira).

## Atualização de ambientes existentes

Carregue o registro acadêmico, recarregue o backend para atualizar o formulário
dos itens e publique a imagem Angular. Preencha e confira os dados nas coleções
existentes. A página do trabalho passa a consultar somente a coleção para esse
bloco. A aba **Metadados** do item omite esses campos da tabela e do seletor.
Valores gravados por versões anteriores ficam preservados no banco.
