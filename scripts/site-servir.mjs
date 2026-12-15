/*
 * Serve a pasta site/ (a página de apresentação) para conferir no navegador antes de publicar.
 *   node scripts/site-servir.mjs        (porta 5180, ou $PORT)
 */
import { readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const PASTA = fileURLToPath(new URL('../site/', import.meta.url))
const PORTA = Number(process.env.PORT ?? 5180)
const TIPO = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.woff2': 'font/woff2' }

createServer(async (pedido, resposta) => {
  const caminho = normalize(decodeURIComponent(new URL(pedido.url, 'http://x').pathname)).replace(/^[\\/]+/, '') || 'index.html'
  try {
    const arquivo = await readFile(join(PASTA, caminho.includes('..') ? 'index.html' : caminho))
    resposta.writeHead(200, { 'Content-Type': TIPO[extname(caminho)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' })
    resposta.end(arquivo)
  } catch {
    resposta.writeHead(404).end('Não encontrado')
  }
}).listen(PORTA, () => console.log(`http://localhost:${PORTA}`))
