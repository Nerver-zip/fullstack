# Frontend

Interface estática em HTML, CSS e JavaScript puro para consumir a API NestJS do
projeto. Permite cadastrar, listar, editar, alterar o status e excluir tarefas e
workers.

## Como executar

Na raiz do projeto, inicie o backend:

```bash
npm run start:dev
```

Em outro terminal, inicie o servidor do frontend:

```bash
npm run start:frontend
```

Depois acesse <http://localhost:5500>.

Por padrão, o frontend consome a API em `http://localhost:3000`. Para usar outro
endereço, defina `window.API_URL` em uma tag `script` antes de `app.js` no
`index.html`:

```html
<script>
  window.API_URL = 'http://192.168.0.10:3000';
</script>
<script src="app.js"></script>
```

## Endpoints utilizados

- `GET /tasks` e `GET /tasks/:id`
- `POST /tasks`
- `PATCH /tasks/:id` (edição de dados e alteração de status)
- `DELETE /tasks/:id`
- `GET /workers` e `GET /workers/:id`
- `POST /workers`
- `PATCH /workers/:id` (edição de dados e alteração de status)
- `DELETE /workers/:id`

O backend habilita CORS em `src/main.ts` para permitir as requisições do
frontend em outra porta.
