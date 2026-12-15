/*
 * Tira os prints da página de apresentação (site/prints/) e os que só o README usa (docs/screenshots/),
 * do app rodando com os dados de demonstração.
 * Suba antes o servidor `demo-desktop` (npx vite --config scripts/demo/vite.config.ts) e passe o endereço:
 *
 *   node scripts/site-prints.mjs http://localhost:5174
 *
 * Usa o puppeteer-core do projeto do vídeo (divulgacao/video) e o Chrome do sistema.
 */
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const RAIZ = fileURLToPath(new URL('..', import.meta.url))
const puppeteer = createRequire(RAIZ + 'divulgacao/video/package.json')('puppeteer-core')
const BASE = process.argv[2] ?? 'http://localhost:5174'
const PASTAS = { site: 'site/prints/', readme: 'docs/screenshots/' }
for (const pasta of Object.values(PASTAS)) mkdirSync(RAIZ + pasta, { recursive: true })

const RESPOSTA = `**Seu mês está tranquilo.** Dezembro deve fechar com **R$ 23.395,00** no total, e R$ 9.100,00 já estão separados nas metas.

O dia mais apertado pela frente é **04/03/2027**, com R$ 8.234,30 na conta: dá para uns **26 dias de gastos**.`

/** Assistente simulado (o mesmo do vídeo): um modelo baixado e uma resposta que chega aos pedaços. */
function simularAssistente(resposta) {
  const interno = {}
  let original
  Object.defineProperty(interno, 'invoke', { configurable: true, get: () => embrulhado, set: (f) => (original = f) })
  window.__TAURI_INTERNALS__ = interno
  const embrulhado = async (cmd, args, opcoes) => {
    if (cmd === 'assistente_estado')
      return { motor: true, modelos: [{ id: 'qwen3.5-4b', bytes: 2_700_000_000, baixado: true, parcial: 0 }], ligado: 'qwen3.5-4b' }
    if (cmd === 'assistente_placa_de_video') return { nome: 'Placa de vídeo', memoriaMb: 8192 }
    if (cmd === 'assistente_ligar' || cmd === 'assistente_desligar' || cmd === 'assistente_parar_resposta') return null
    if (cmd === 'assistente_responder') {
      const canal = args.canal
      const enviar = (index, corpo) => window.__TAURI_INTERNALS__.runCallback(canal.id, { index, ...corpo })
      const pedacos = args.maxTokens <= 8 ? [] : resposta.match(/[\s\S]{1,14}/g)
      pedacos.forEach((texto, i) => enviar(i, { message: { tipo: 'trecho', texto } }))
      enviar(pedacos.length, { message: { tipo: 'fim', cortada: false } })
      enviar(pedacos.length + 1, { end: true })
      return null
    }
    return original(cmd, args, opcoes)
  }
}

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--hide-scrollbars'],
})
const page = await browser.newPage()
await page.evaluateOnNewDocument(() => localStorage.setItem('versao-vista', '99.0.0'))
await page.evaluateOnNewDocument(simularAssistente, RESPOSTA)
const espera = (ms) => new Promise((r) => setTimeout(r, ms))

/** Abre uma tela no tamanho e no tema pedidos, faz o que `antes` mandar e salva o print. */
async function print(nome, caminho, { largura = 1440, altura = 900, escuro = false, antes, pasta = PASTAS.site } = {}) {
  await page.setViewport({ width: largura, height: altura, deviceScaleFactor: largura < 600 ? 2 : 1.5 })
  await page.emulateMediaFeatures([
    { name: 'prefers-color-scheme', value: escuro ? 'dark' : 'light' },
    { name: 'prefers-reduced-motion', value: 'reduce' },
  ])
  await page.goto(BASE + caminho, { waitUntil: 'networkidle0' })
  await espera(800)
  if (antes) await antes()
  await espera(600)
  await page.screenshot({ path: `${RAIZ}${pasta}${nome}.jpg`, type: 'jpeg', quality: 88 })
  console.log(`${pasta}${nome}.jpg`)
}

const tecla = (t) => async () => {
  await page.keyboard.press(t)
  await espera(900)
}

/** Clica no primeiro botão com esse texto. */
async function clicar(texto) {
  const botao = await page.evaluateHandle((t) => [...document.querySelectorAll('button')].find((b) => b.textContent.trim().toLowerCase() === t), texto)
  await botao.click()
  await espera(900)
}

await print('planilha', '/planilha')
await print('planilha-escuro', '/planilha', { escuro: true })
await print('lancamentos', '/lancamentos')
await print('economias', '/economias')
await print('dashboard', '/dashboard')
await print('a-pagar', '/planilha', {
  antes: async () => {
    await tecla('p')()
    await clicar('pôr na lista')
  },
})
await print('assistente', '/planilha', {
  antes: async () => {
    await tecla('a')()
    await page.type('textarea', 'Como está o meu mês?')
    await page.keyboard.press('Enter')
    await espera(2500)
  },
})
/* Os que só o README usa (os outros ele pega de site/prints/). */
const readme = { pasta: PASTAS.readme }
await print('planilha-dia', '/planilha', {
  ...readme,
  antes: async () => {
    await page.click('tr[data-dia][data-no-calculo] button')
    await espera(600)
  },
})
await print('novo-lancamento', '/planilha', { ...readme, antes: tecla('n') })
await print('organizacao', '/organizacao', readme)
await print('caixas', '/organizacao?aba=caixas', readme)
await print('atalhos', '/planilha', {
  ...readme,
  antes: async () => {
    await page.keyboard.type('?')
    await espera(900)
  },
})
await browser.close()
