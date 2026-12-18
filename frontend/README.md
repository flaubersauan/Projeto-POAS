# MovieScore frontend

Frontend Next.js do MovieScore. Para subir o projeto completo com backend e
MySQL, consulte o [README principal](../README.md).

## Requisitos

- Node.js 22;
- backend MovieScore acessível. Defina `BACKEND_URL` para a URL do backend
  quando ela não for `http://localhost:8000`.

## Desenvolvimento local

```sh
npm ci
npm run dev
```

Abra <http://localhost:3000>. Para criar uma versão de produção local:

```sh
npm run build
npm start
```

## Verificações

```sh
npm test
npm run lint
npx tsc --noEmit
```

Os testes E2E usam Playwright e o ambiente Docker Compose com mocks de catálogo.
As instruções estão no [README principal](../README.md#desenvolvimento-e-testes).
