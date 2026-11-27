const http = require('node:http');
const { readFile } = require('node:fs/promises');
const { extname, join, resolve, sep } = require('node:path');

const raiz = resolve(__dirname);
const porta = Number(process.env.PORT ?? 5500);

const tiposConteudo = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const servidor = http.createServer(async (requisicao, resposta) => {
  const url = new URL(requisicao.url, `http://${requisicao.headers.host}`);
  const caminhoPedido = decodeURIComponent(url.pathname);
  const arquivo = resolve(
    join(raiz, caminhoPedido === '/' ? 'index.html' : caminhoPedido),
  );

  if (arquivo !== raiz && !arquivo.startsWith(`${raiz}${sep}`)) {
    resposta.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    resposta.end('Acesso negado');
    return;
  }

  try {
    const conteudo = await readFile(arquivo);
    resposta.writeHead(200, {
      'Content-Type':
        tiposConteudo[extname(arquivo)] ?? 'application/octet-stream',
    });
    resposta.end(conteudo);
  } catch {
    resposta.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    resposta.end('Arquivo não encontrado');
  }
});

servidor.listen(porta, () => {
  console.log(`Frontend disponível em http://localhost:${porta}`);
});
