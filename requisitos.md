# Requisitos MovieScore


### Requisitos funcionais
| RF | Requisito | Descrição |
| --- | --- | --- |
| RF01 | Cadastro de usuários | No sistema devem existir funcionalidades para o cadastro do usuário. |
| RF02 | Autenticação | Deve haver possibilidade de realizar login e logout.|
| RF03 | Avaliações | Deve ser possível avaliar um filme, série ou anime em uma pontuação de estrelas, de meia estrela até um máximo de 5 e opcionalmente, escrever um comentário.|
| RF04 | Favoritos |Deve ser possível para o usuário adicionar um conteúdo a uma lista de favoritos.|
| RF05 | Assistidos | Deve ser possível para o usuário adicionar um conteúdo a uma lista de assistidos.
| RF06 | Perfil de usuário | O usuário pode customizar seu perfil com um texto de “Sobre mim” de até 500 caracteres, foto e até 10 gêneros favoritos do catálogo canônico MovieScore, disponível em `GET /usuarios/generos` e independente dos identificadores das APIs externas. O perfil e as listas de favoritos, assistidos e avaliações são visíveis publicamente, sem expor dados privados como e-mail.
| RF07 | Buscar por nome | Deve ser possível realizar a pesquisa dos conteúdos por nome, selecionando se quer buscar por filme/série ou anime.
| RF08 | Conteúdo em destaque| Listagem dos filmes, séries e animes (separadamente) melhores avaliados, em ordem decrescente. Será exibida na página inicial porém de forma limitada, para visualizar mais conteúdo, deverá acessar a página específica para conteúdos de destaque.|



### Requisitos não funcionais
| RNF | Requisito | Descrição |
| --- | --- | --- |
| RNF01 | APIs externas e cache mínimo de metadados | TMDB (filmes e séries) e Kitsu (animes) são as fontes oficiais dos dados de conteúdo. O banco mantém somente a identidade externa e os metadados mínimos necessários para relacionar avaliações/listas e exibir esses conteúdos nas listas pessoais; não armazena o payload completo das APIs. |
| RNF02 | Usabilidade | Todas as funcionalidades da aplicação devem ter um meio de acesso via interface web.|
| RNF03 | Autenticação | A autenticação deve ser realizada com tokens JWT.|
| RNF04 | Acesso | As funcionalidades de avaliar, comentar e favoritar devem ser restritas a usuários autenticados.|

#### Política de cache de metadados (RNF01)

- `conteudo` guarda a identidade do registro externo (`id_externo`, `api_fonte` e `tipo`), necessária para relacionar avaliações, favoritos e assistidos.
- `filme`, `serie` e `anime` guardam somente os campos de exibição usados nessas listas: título, título original, status, referências de capa/banner e data de lançamento. Descrições, gêneros/categorias e o payload completo do provedor não são persistidos.
- Busca e listagens de catálogo usam as respostas atuais das APIs e não gravam esses resultados no banco. A abertura de um detalhe consulta a API correspondente e, quando bem-sucedida, atualiza o cache local e seu `data_atualizacao`. Falhas da API não substituem o cache por dados incompletos.
- Favoritos e assistidos usam o último cache sincronizado; ele pode ficar desatualizado até o próximo acesso ao detalhe (ou operação que consulte esse detalhe). Não há atualização periódica nem garantia de frescor nessas listas.
- URLs de imagem são referências externas, não arquivos controlados pelo MovieScore. Uma imagem Kitsu pode expirar ou ficar indisponível; a interface exibe o fallback e a referência é renovada no próximo acesso bem-sucedido ao detalhe.
