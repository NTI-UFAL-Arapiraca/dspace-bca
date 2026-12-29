# RFCs dos overrides do DSpace

Este diretório registra cada comportamento em que o projeto sobrescreve ou
complementa o frontend ou o backend oficial do DSpace. As RFCs são a fonte
de contexto para reaplicar e revisar essas diferenças ao atualizar as imagens.

| RFC | Decisão |
| --- | --- |
| [0001](0001-build-e-ativacao-do-tema-custom.md) | Compilar e ativar o tema local sobre a imagem oficial. |
| [0002](0002-remocao-do-banner-promocional.md) | Remover o banner promocional da página inicial. |
| [0003](0003-idioma-anonimo-padrao-pt-br.md) | Usar pt-BR para visitantes anônimos sem preferência. |
| [0004](0004-metadados-academicos-na-pagina-do-item.md) | Exibir orientador e banca na página do item. |
| [0005](0005-formatacao-localizada-da-data.md) | Formatar datas no padrão brasileiro em pt-BR. |
| [0006](0006-alinhamento-justificado-do-resumo.md) | Justificar o texto do resumo. |
| [0007](0007-negociacao-de-idioma-dos-metadados.md) | Filtrar metadados públicos por idioma e preservar todos no editor. |
| [0008](0008-formulario-de-resumos-multilingues.md) | Permitir abstracts repetíveis e qualificados por idioma. |
| [0009](0009-ocultacao-de-notas-internas.md) | Ocultar provenance do público. |
| [0010](0010-nome-publico-do-repositorio.md) | Usar o nome institucional na API e na interface. |
| [0011](0011-endpoint-oai-pmh.md) | Publicar e configurar o endpoint OAI-PMH do backend. |
| [0012](0012-seo-sitemaps-robots-ssr.md) | Ativar e validar sitemap, robots.txt e SSR. |
| [0013](0013-banco-geoip-geolite2.md) | Configurar o GeoLite2 City para estatísticas geográficas. |
| [0014](0014-pessoas-e-metadados-academicos.md) | Integrar pessoas, formulários acadêmicos e perfis por papel. |
| [0015](0015-experiencia-visual-do-repositorio.md) | Orientar a descoberta e organizar a leitura no tema institucional. |
| [0016](0016-preview-integrado-de-pdfs.md) | Integrar a leitura de PDFs com abas e visualizador local. |
| [0017](0017-registro-completo-so-para-administradores.md) | Restringir a visualização de metadados completos à administração no Angular. |
| [0018](0018-resumos-publicos-em-todos-os-idiomas.md) | Exibir todos os idiomas dos resumos, com prévias de 10 linhas e expansão individual. |
| [0019](0019-cache-de-intervalos-dos-pdfs.md) | Reutilizar trechos já baixados dos PDFs ao alternar entre abas. |
| [0020](0020-ano-de-publicacao-e-data-de-defesa.md) | Separar o ano de publicação da data de defesa nos metadados e na página do item. |
| [0021](0021-desativar-cadastro-publico.md) | Bloquear o cadastro público de contas por senha e e-mail. |
| [0022](0022-vlibras-widget.md) | Integrar o VLibras oficial no tema, somente no navegador e sem duplicação entre rotas. |
| [0023](0023-grande-area-cnpq.md) | Preservar e exibir a grande área CNPq do legado em campo próprio. |
| [0024](0024-mounts-producao-e-prefixo-rest.md) | Permitir escrita nos binds SAF e GeoLite2 e encaminhar o prefixo público do backend. |
| [0025](0025-faceta-de-ano-de-publicacao.md) | Oferecer contagem por ano de publicação em uma configuração Discovery de agregados. |
| [0026](0026-sistema-visual-folha-de-rosto.md) | Adotar o sistema visual Folha de Rosto, com busca de trabalhos sem Person e faceta CNPq. |
| [0027](0027-busca-e-cartao-no-celular.md) | Compactar o cartão de trabalho e abrir filtros e ordenação em painéis inferiores no celular. |
| [0028](0028-estatisticas-de-uso.md) | Mostrar as estatísticas de uso com número principal, meses, origem e tabelas, por relatório e sem dados derivados. |
| [0029](0029-observacoes-publicas-do-legado.md) | Migrar as observações públicas para um campo editável pela biblioteca. |
| [0030](0030-citacoes-de-trabalhos.md) | Exibir e gerar citações, com indicação de dados ausentes no registro. |
| [0031](0031-programas-de-pos-graduacao.md) | Cadastrar o programa de pós-graduação e oferecer a consulta pela Plataforma Sucupira. |
| [0032](0032-cursos-e-colecoes-sem-arvore.md) | Listar cursos e coleções por unidade e nível, sem árvore expansível e sem depender de nomes. |
| [0033](0033-documentos-administrativos-restritos.md) | Guardar termos, atas e fichas do legado em um bundle lido só por administradores. |
| [0034](0034-metricas-internas-dspace.md) | Coletar métricas da infraestrutura em outra VM por HTTPS autenticado. |
| [0035](0035-modelos-de-email-em-portugues.md) | Traduzir os modelos de e-mail para pt-BR, em texto puro, e guardar a proposta em HTML. |
| [0036](0036-dados-do-curso-nas-referencias.md) | Completar as referências com grau, curso, instituição e cidade cadastrados na coleção. |

Uma nova alteração por override deve incluir sua RFC neste índice no mesmo
commit. Cada RFC deve identificar arquivos, consequência operacional e testes.
