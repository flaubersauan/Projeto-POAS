# MovieScore

MovieScore é uma aplicação para descobrir, avaliar e organizar filmes, séries e
animes. O projeto contém uma API FastAPI, uma interface Next.js e um banco MySQL.

## Pré-requisitos

- Docker com Docker Compose v2;
- uma chave de API do TMDB para carregar filmes e séries.

Para executar testes fora dos containers, também são necessários Python 3.13+
e Node.js 22+.

## Executar com Docker Compose

1. Copie `.env.example` para `.env` e preencha as credenciais do MySQL, as duas
   chaves JWT e `TMDB_API_KEY`. As chaves JWT devem ser diferentes e ter pelo
   menos 32 caracteres aleatórios.

   No PowerShell:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Construa e inicie os serviços:

   ```sh
   docker compose up --build -d
   ```

   O backend aguarda a disponibilidade do MySQL e aplica as migrations Alembic
   na inicialização.

3. Acesse:

   - Frontend: <http://localhost:3000>
   - API e documentação OpenAPI: <http://localhost:8000/docs>

   O MySQL não publica uma porta no host. A API fica publicada somente em
   `127.0.0.1:8000`.

Para acompanhar os serviços ou encerrá-los:

```sh
docker compose logs -f
docker compose down
```

Os dados do MySQL e os arquivos enviados são mantidos em volumes do Compose.
Para executar migrations manualmente:

```sh
docker compose exec backend alembic upgrade head
```

## Dados de desenvolvimento

O seed fictício é executado no backend e requer as dependências Python:

```sh
cd backend
python -m pip install -r requirements.txt
python seed.py --usuarios 100 --conteudos 200 --avaliacoes 500
```

Veja [docs/seed.md](docs/seed.md) para todas as opções e para inserir favoritos
ou assistidos usando conteúdos reais.

## Desenvolvimento e testes

### Backend

Com um MySQL acessível e as variáveis de ambiente configuradas (por exemplo,
usando `.env`), instale as dependências e execute os testes:

```sh
cd backend
python -m pip install -r requirements-test.txt
python -m pytest -q
```

### Frontend

```sh
cd frontend
npm ci
npm run dev
```

Em outro terminal, os testes unitários, lint e verificação de tipos podem ser
executados com:

```sh
npm test
npm run lint
npx tsc --noEmit
```

O fluxo E2E usa o Docker Compose e mocks locais do TMDB e Kitsu. Copie
`.env.e2e.example` para `.env.e2e`, inicie o ambiente e rode Playwright:

```powershell
Copy-Item .env.e2e.example .env.e2e
docker compose --env-file .env.e2e -f docker-compose.yaml -f docker-compose.e2e.yaml up --build -d
cd frontend
npm ci
npx playwright install chromium
npm run test:e2e
```

Ao terminar, pare os serviços com `docker compose --env-file .env.e2e -f
docker-compose.yaml -f docker-compose.e2e.yaml down`.

## Documentação

- [Paginação da API](docs/paginacao.md)
- [Seed e dados fictícios](docs/seed.md)
- [Frontend](frontend/README.md)
