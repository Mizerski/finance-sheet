/**
 * Menu lateral (a partir de 64rem): aberto, com os nomes, ou recolhido, só com as formas. A escolha fica só neste
 * aparelho, como o tema. Abaixo de `CABE_ABERTO` ele fica sempre recolhido, para sobrar espaço para as telas.
 */
const CHAVE = 'menu-lateral'

/** Largura do menu, em rem. As telas que contam largura (meses da Planilha) descontam este valor. */
export const LARGURA_MENU = { aberto: 17, recolhido: 6 } as const

/** A partir de quando o menu aparece (abaixo, as telas vão para a barra de baixo). */
export const TEM_MENU = '(min-width: 64rem)'

/** A partir de quando o menu pode ficar aberto. */
export const CABE_ABERTO = '(min-width: 80rem)'

const ouvintes = new Set<() => void>()

/** Sem armazenamento (navegação privada), a escolha vale só até fechar. */
let semArmazenamento: boolean | null = null

export function menuRecolhido(): boolean {
  if (semArmazenamento !== null) return semArmazenamento
  try {
    return localStorage.getItem(CHAVE) === 'recolhido'
  } catch {
    return false
  }
}

export function escolherMenuRecolhido(recolhido: boolean) {
  try {
    if (recolhido) localStorage.setItem(CHAVE, 'recolhido')
    else localStorage.removeItem(CHAVE)
  } catch {
    semArmazenamento = recolhido
  }
  ouvintes.forEach((ouvinte) => ouvinte())
}

/** Também acompanha a escolha feita em outra janela. */
export function assinarMenuLateral(ouvinte: () => void) {
  const deOutraAba = (e: StorageEvent) => e.key === CHAVE && ouvinte()
  ouvintes.add(ouvinte)
  window.addEventListener('storage', deOutraAba)
  return () => {
    ouvintes.delete(ouvinte)
    window.removeEventListener('storage', deOutraAba)
  }
}
