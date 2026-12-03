# Script de seed

O script `backend/seed.py` oferece três modalidades de preparo de dados:

1. **Dados fictícios** para testes de volume e performance no banco local.
2. **Dados reais** para adicionar rapidamente animes, filmes e séries aos favoritos de um usuário.
3. **Dados reais** para adicionar rapidamente animes, filmes e séries à lista de assistidos de um usuário.

Execute o script a partir do diretório `backend`:

```bash
cd backend
python3 seed.py
```

Ao executar o script sem argumentos, um menu interativo permite escolher uma modalidade ou encerrar:

```text
1 - Popular todas as tabelas com dados fictícios para testes de performance
2 - Popular os favoritos de um usuário com dados reais
3 - Popular a lista de assistidos de um usuário com dados reais
4 - Sair
```

---

## 1. Popular dados fictícios

Esta modalidade cria usuários, conteúdos e suas relações fictícias diretamente no banco de dados.

Os registros existentes são preservados por padrão. As quantidades informadas representam o total de novos registros que devem ser criados nesta execução.

### Comando

```bash
python3 seed.py --usuarios 1000 --conteudos 2000 --avaliacoes 5000 --favoritos 3000 --assistidos 3000
```

Também é possível iniciar o menu e escolher a opção `1`.

### Parâmetros

| Parâmetro | Tipo | Padrão | Descrição |
|---|---:|---:|---|
| `--usuarios` | inteiro | `1000` | Quantidade de usuários fictícios a criar. |
| `--conteudos` | inteiro | `2000` | Quantidade de conteúdos fictícios a criar. Cada conteúdo recebe um registro correspondente em `anime`, `filme` ou `serie`. |
| `--avaliacoes` | inteiro | `5000` | Quantidade de avaliações fictícias a criar. |
| `--favoritos` | inteiro | `3000` | Quantidade de relações fictícias de favoritos a criar. |
| `--assistidos` | inteiro | `3000` | Quantidade de relações fictícias de assistidos a criar. |
| `--batch` | inteiro | `1000` | Quantidade de registros processados por lote. Deve ser maior que zero. |
| `--seed` | inteiro | aleatório | Seed usado pelos geradores aleatórios para permitir resultados reproduzíveis. |
| `--reset` | flag | desativado | Remove dados das entidades antes de iniciar a população. |

Nenhuma quantidade pode ser negativa e `--batch` deve ser positivo.

### Dados gerados

- Usuários recebem nome fictício, email no formato `usuario.seed.<numero>@example.com` e a senha padrão `12345678`.
- A senha padrão é armazenada em formato de hash.
- Os conteúdos recebem um tipo aleatório: filme, série ou anime.
- O registro principal é associado a uma tabela específica do tipo correspondente.
- Títulos, descrições, status e datas são gerados aleatoriamente.
- Avaliações recebem nota e, em parte dos registros, comentário fictício.
- Favoritos e assistidos usam combinações únicas de usuário e conteúdo.

### Relações existentes

Avaliações, favoritos e assistidos não são duplicados. O script verifica as combinações já existentes e cria apenas pares de usuário e conteúdo ainda disponíveis.

### Lotes

O parâmetro `--batch` controla quantos registros são inseridos por transação/lote:

```bash
python3 seed.py --batch 2000
```

Batches maiores podem acelerar a execução, mas aumentam o uso de memória e CPU. Não é recomendado usar valores maiores que `5000`.

### Seed reproduzível

Para repetir a geração de dados com a mesma sequência aleatória:

```bash
python3 seed.py --seed 42 --usuarios 100 --conteudos 200 --avaliacoes 500
```

### Limpar os dados antes de popular

A opção `--reset` apaga todos os dados das entidades relacionadas antes da criação:

```bash
python3 seed.py --reset --usuarios 100 --conteudos 200
```

Essa opção remove avaliações, favoritos, assistidos, animes, filmes, séries, conteúdos e usuários. Ela deve ser usada com cuidado.

Exemplo completo em banco vazio:

```bash
python3 seed.py --reset --usuarios 100 --conteudos 200 --avaliacoes 500 --seed 42
```

Com todas as quantidades igual a zero, o script preserva as entidades existentes e não cria novos registros:

```bash
python3 seed.py --usuarios 0 --conteudos 0 --avaliacoes 0 --favoritos 0 --assistidos 0
```

---

## 2. Popular favoritos reais

Esta modalidade consulta a própria API da aplicação e adiciona os primeiros dez resultados populares de cada categoria aos favoritos de um usuário:

- 10 animes da rota `/animes/populares?page=1`;
- 10 filmes da rota `/filmes/populares?page=1`;
- 10 séries da rota `/series/populares?page=1`.

O script realiza login, obtém o token de acesso e envia cada favorito usando o respectivo endpoint protegido:

- `POST /animes/{id}/favoritos`;
- `POST /filmes/{id}/favoritos`;
- `POST /series/{id}/favoritos`.

### Executar pelo menu

```bash
python3 seed.py
```

Escolha a opção `2`. Em seguida, informe o email e a senha solicitados.

### Executar diretamente

Com email e senha informados:

```bash
python3 seed.py --base-url http://localhost:8000 --email usuario@example.com --senha 12345678
```

Com apenas o email informado, a senha é solicitada de forma oculta:

```bash
python3 seed.py --base-url http://localhost:8000 --email usuario@example.com
```

Com nenhum parâmetro de credencial informado, o script solicitará ambos:

```bash
python3 seed.py --base-url http://localhost:8000
```

Para detectar esta modalidade pela linha de comando, use pelo menos um dos parâmetros `--base-url`, `--email` ou `--senha`.

### Parâmetros

| Parâmetro | Tipo | Padrão | Descrição |
|---|---:|---:|---|
| `--base-url` | texto | `http://localhost:8000` ou `MOVIESCORE_API_URL` | URL base do backend. |
| `--email` | texto | solicitado interativamente | Email do usuário autenticado. |
| `--senha` | texto | solicitado de forma oculta | Senha do usuário autenticado. |

A variável de ambiente `MOVIESCORE_API_URL` pode definir o endereço da API:

```bash
export MOVIESCORE_API_URL=http://localhost:8000
python3 seed.py --email usuario@example.com
```

O valor de `--base-url` tem precedência sobre `MOVIESCORE_API_URL`.

### Credenciais

- O email deve pertencer a um usuário cadastrado.
- O login é feito em `POST /auth/login`.
- A senha pode ser fornecida diretamente pelo argumento `--senha`, mas isso pode deixá-la registrada no histórico do terminal.
- Se `--senha` não for informado, o script usa entrada oculta por meio de `getpass`.

### Resultados

O script informa, para cada categoria:

- quantidade encontrada na primeira página;
- cada conteúdo novo adicionado;
- conteúdos já presentes nos favoritos;
- erros individuais encontrados;
- total de novos favoritos adicionados.

Respostas esperadas:

- `204 No Content`: favorito adicionado;
- `409 Conflict`: conteúdo já estava nos favoritos;
- outros códigos: erro exibido no terminal sem interromper necessariamente as demais categorias.

### Dependências

Esta modalidade depende da API estar em execução e acessível no endereço informado. Para o Docker Compose local, o endereço padrão normalmente é:

```text
http://localhost:8000
```

É necessário que o backend tenha as dependências Python instaladas, incluindo o pacote `requests`:

```bash
python3 -m pip install -r requirements.txt
```

---

## 3. Popular assistidos reais

Esta modalidade consulta a API da aplicação e adiciona os primeiros dez resultados populares de cada categoria à lista de assistidos do usuário:

- 10 animes da rota `/animes/populares?page=1`;
- 10 filmes da rota `/filmes/populares?page=1`;
- 10 séries da rota `/series/populares?page=1`.

O script realiza login, obtém o token de acesso e envia cada conteúdo usando os endpoints protegidos:

- `POST /animes/{id}/assistidos`;
- `POST /filmes/{id}/assistidos`;
- `POST /series/{id}/assistidos`.

### Executar pelo menu

```bash
python3 seed.py
```

Escolha a opção `3`. Em seguida, informe o email e a senha solicitados.

### Executar diretamente

Use `--assistidos-usuario` para selecionar esta modalidade. Com email e senha informados:

```bash
python3 seed.py --assistidos-usuario --base-url http://localhost:8000 --email usuario@example.com --senha 12345678
```

Com apenas o email, a senha é solicitada de forma oculta:

```bash
python3 seed.py --assistidos-usuario --base-url http://localhost:8000 --email usuario@example.com
```

Com nenhum parâmetro de credencial informado, o script solicitará ambos:

```bash
python3 seed.py --assistidos-usuario
```

O sinalizador `--assistidos-usuario` distingue este fluxo do seed fictício, no qual `--assistidos` define a quantidade de relações a criar.

Os parâmetros `--base-url`, `--email` e `--senha`, a variável `MOVIESCORE_API_URL` e as regras de credenciais são os mesmos descritos em [Popular favoritos reais](#2-popular-favoritos-reais).

### Resultados

O script informa os conteúdos adicionados, os que já estavam na lista de assistidos, erros individuais e o total de novos itens. As respostas esperadas são:

- `204 No Content`: conteúdo adicionado à lista de assistidos;
- `409 Conflict`: conteúdo já estava na lista;
- outros códigos: erro exibido no terminal sem interromper necessariamente as demais categorias.

Esta modalidade também depende da API estar em execução e acessível no endereço informado, e das dependências Python instaladas.

## Exemplos rápidos

Popular dados fictícios com 100 usuários e 200 conteúdos:

```bash
python3 seed.py --usuarios 100 --conteudos 200
```

Popular dados fictícios e limpar o banco antes:

```bash
python3 seed.py --reset --usuarios 100 --conteudos 200 --avaliacoes 500
```

Gerar favoritos reais para um usuário:

```bash
python3 seed.py --base-url http://localhost:8000 --email usuario@example.com
```

Gerar assistidos reais para um usuário:

```bash
python3 seed.py --assistidos-usuario --base-url http://localhost:8000 --email usuario@example.com
```
