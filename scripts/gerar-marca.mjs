/*
 * Gera as imagens da marca que não saem do front: o ícone do app (SVG, de onde o `tauri icon` tira os PNG, o .ico e
 * o .icns), o favicon e as imagens dos instaladores do Windows (BMP de 24 bits, o único formato que o NSIS e o WiX
 * aceitam). A marca é só geometria (quadrado vermelho, círculo azul, triângulo amarelo, quarto de círculo preto),
 * então o script desenha os pixels sozinho, sem biblioteca de imagem.
 *
 *   node scripts/gerar-marca.mjs
 *   npx tauri icon src-tauri/icons/icone.svg     (depois de mudar o ícone; apague icons/android e icons/ios)
 *
 * As cores são os tokens do tema claro de src/index.css convertidos para sRGB.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const RAIZ = fileURLToPath(new URL('..', import.meta.url))
const COR = {
  vermelho: '#d4302e',
  azul: '#1745c2',
  amarelo: '#f6c330',
  papel: '#fdfcfa',
  fundo: '#f2f0eb',
  tinta: '#171613',
  branco: '#ffffff',
}

/* Formas: cada uma sabe dizer se um ponto está dentro dela e se escrever em SVG. */
const retangulo = (x, y, l, a, cor) => ({
  cor,
  dentro: (px, py) => px >= x && px < x + l && py >= y && py < y + a,
  svg: `<rect x="${x}" y="${y}" width="${l}" height="${a}" fill="${cor}"/>`,
})
const quadrado = (x, y, t, cor) => retangulo(x, y, t, t, cor)
const circulo = (x, y, t, cor) => ({
  cor,
  dentro: (px, py) => (px - x - t / 2) ** 2 + (py - y - t / 2) ** 2 <= (t / 2) ** 2,
  svg: `<circle cx="${x + t / 2}" cy="${y + t / 2}" r="${t / 2}" fill="${cor}"/>`,
})
const triangulo = (x, y, t, cor) => ({
  cor,
  dentro: (px, py) => py >= y && py < y + t && Math.abs(px - x - t / 2) <= ((py - y) / t) * (t / 2),
  svg: `<path d="M${x + t / 2} ${y}L${x + t} ${y + t}H${x}Z" fill="${cor}"/>`,
})
const quarto = (x, y, t, cor) => ({
  cor,
  dentro: (px, py) => px >= x && px < x + t && py >= y && py < y + t && (px - x - t) ** 2 + (py - y - t) ** 2 <= t ** 2,
  svg: `<path d="M${x} ${y + t}A${t} ${t} 0 0 1 ${x + t} ${y}V${y + t}Z" fill="${cor}"/>`,
})

/** As quatro formas da marca do menu, em 2×2, a partir de (x, y), cada uma com lado `t` e `vao` entre elas. */
const marca2x2 = (x, y, t, vao) => [
  quadrado(x, y, t, COR.vermelho),
  circulo(x + t + vao, y, t, COR.azul),
  triangulo(x, y + t + vao, t, COR.amarelo),
  quarto(x + t + vao, y + t + vao, t, COR.tinta),
]

/** As três formas da marca em fila (como no cabeçalho), centradas na altura `a` e terminando em `direita`. */
function marcaEmFila(direita, a, t, vao) {
  const x = direita - 3 * t - 2 * vao
  const y = Math.round((a - t) / 2)
  return [quadrado(x, y, t, COR.vermelho), circulo(x + t + vao, y, t, COR.azul), triangulo(x + 2 * (t + vao), y, t, COR.amarelo)]
}

/**
 * O ícone: um cartão de papel com contorno preto e sombra dura (o bloco do app) e a marca 2×2 dentro.
 * Desenhado em 1024; nos tamanhos pequenos o contorno e as quatro cores continuam legíveis.
 */
function icone() {
  const [cartao, borda, sombra, t, vao] = [864, 48, 64, 320, 56]
  const dentro = 48 + (cartao - 2 * t - vao) / 2
  return [
    quadrado(48 + sombra, 48 + sombra, cartao, COR.tinta),
    quadrado(48, 48, cartao, COR.tinta),
    quadrado(48 + borda, 48 + borda, cartao - 2 * borda, COR.papel),
    ...marca2x2(dentro, dentro, t, vao),
  ]
}

/**
 * Cartaz da lateral do instalador: grade de blocos de `c` px com as formas da marca, separados por réguas pretas,
 * como a `Composicao` das telas avulsas. `l` × `a` é o tamanho da coluna.
 */
function cartaz(l, a) {
  const c = l / 2
  const regua = 2
  const blocos = [
    [COR.fundo, (x, y, t) => quadrado(x, y, t, COR.vermelho)],
    [COR.fundo, (x, y, t) => circulo(x, y, t, COR.azul)],
    [COR.amarelo, (x, y, t) => quarto(x, y, t, COR.tinta)],
    [COR.tinta, (x, y, t) => triangulo(x, y, t, COR.amarelo)],
    [COR.azul, (x, y, t) => circulo(x, y, t, COR.amarelo)],
    [COR.vermelho, (x, y, t) => triangulo(x, y, t, COR.papel)],
    [COR.fundo, (x, y, t) => quarto(x, y, t, COR.vermelho)],
    [COR.tinta, (x, y, t) => quadrado(x, y, t, COR.papel)],
  ]
  const formas = [retangulo(0, 0, l, a, COR.fundo)]
  blocos.forEach(([fundo, forma], i) => {
    const [x, y] = [(i % 2) * c, Math.floor(i / 2) * c]
    const margem = Math.round(c * 0.22)
    formas.push(retangulo(x, y, c, c, fundo), forma(x + margem, y + margem, c - 2 * margem))
  })
  for (let linha = 1; linha * c < a; linha++) formas.push(retangulo(0, linha * c - regua / 2, l, regua, COR.tinta))
  formas.push(retangulo(c - regua / 2, 0, regua, a, COR.tinta), retangulo(l - regua, 0, regua, a, COR.tinta))
  return formas
}

/** Pinta as formas, em ordem, numa grade de pixels; cada pixel é a média de 4×4 amostras (bordas lisas). */
function pintar(formas, l, a, escala = 1) {
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  const cores = formas.map((f) => rgb(f.cor))
  const pixels = new Uint8Array(l * a * 3)
  const N = 4
  for (let y = 0; y < a; y++) {
    for (let x = 0; x < l; x++) {
      const soma = [0, 0, 0]
      for (let sy = 0; sy < N; sy++) {
        for (let sx = 0; sx < N; sx++) {
          const [px, py] = [(x + (sx + 0.5) / N) / escala, (y + (sy + 0.5) / N) / escala]
          let cor = [255, 255, 255]
          for (let i = formas.length - 1; i >= 0; i--) {
            if (formas[i].dentro(px, py)) {
              cor = cores[i]
              break
            }
          }
          for (let k = 0; k < 3; k++) soma[k] += cor[k]
        }
      }
      for (let k = 0; k < 3; k++) pixels[(y * l + x) * 3 + k] = Math.round(soma[k] / (N * N))
    }
  }
  return pixels
}

/** BMP de 24 bits sem compressão: linhas de baixo para cima, em BGR, cada uma completada até múltiplo de 4 bytes. */
function bmp(pixels, l, a) {
  const linha = Math.ceil((l * 3) / 4) * 4
  const arquivo = Buffer.alloc(54 + linha * a)
  arquivo.write('BM')
  arquivo.writeUInt32LE(arquivo.length, 2)
  arquivo.writeUInt32LE(54, 10)
  arquivo.writeUInt32LE(40, 14)
  arquivo.writeInt32LE(l, 18)
  arquivo.writeInt32LE(a, 22)
  arquivo.writeUInt16LE(1, 26)
  arquivo.writeUInt16LE(24, 28)
  arquivo.writeUInt32LE(linha * a, 34)
  arquivo.writeInt32LE(2835, 38)
  arquivo.writeInt32LE(2835, 42)
  for (let y = 0; y < a; y++) {
    for (let x = 0; x < l; x++) {
      const [de, para] = [(y * l + x) * 3, 54 + (a - 1 - y) * linha + x * 3]
      arquivo[para] = pixels[de + 2]
      arquivo[para + 1] = pixels[de + 1]
      arquivo[para + 2] = pixels[de]
    }
  }
  return arquivo
}

function salvar(caminho, conteudo) {
  const destino = RAIZ + caminho
  mkdirSync(dirname(destino), { recursive: true })
  writeFileSync(destino, conteudo)
  console.log(caminho)
}

const svg = (formas, lado, comentario) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}" viewBox="0 0 ${lado} ${lado}">\n  <!-- ${comentario} Gerado por scripts/gerar-marca.mjs. -->\n${formas.map((f) => `  ${f.svg}`).join('\n')}\n</svg>\n`

salvar('src-tauri/icons/icone.svg', svg(icone(), 1024, 'Ícone do app: a marca 2×2 num cartão de papel com contorno preto e sombra dura.'))
salvar('public/favicon.svg', svg(marca2x2(0, 0, 30, 4), 64, 'Favicon: as quatro formas da marca.'))

const BRANCO = (l, a) => retangulo(0, 0, l, a, COR.branco)
const imagens = {
  'nsis-cabecalho.bmp': [150, 57, [BRANCO(150, 57), ...marcaEmFila(138, 57, 26, 6)]],
  'nsis-lateral.bmp': [164, 314, cartaz(164, 314)],
  'wix-faixa.bmp': [493, 58, [BRANCO(493, 58), ...marcaEmFila(478, 58, 28, 7)]],
  'wix-janela.bmp': [493, 312, [BRANCO(493, 312), ...cartaz(164, 312)]],
}
for (const [nome, [l, a, formas]] of Object.entries(imagens)) {
  salvar(`src-tauri/instalador/${nome}`, bmp(pintar(formas, l, a), l, a))
}
