import { useEffect } from 'react'

/**
 * A folha sai sempre no tema claro: enquanto a impressão está aberta (pelo botão ou por Ctrl+P), tira a classe
 * `dark` do `<html>` e a devolve depois. Imprimir o grafite gastaria tinta e apagaria os contornos.
 */
export function useImpressaoClara() {
  useEffect(() => {
    let eraEscuro = false
    const antes = () => {
      eraEscuro = document.documentElement.classList.contains('dark')
      document.documentElement.classList.remove('dark')
    }
    const depois = () => {
      if (eraEscuro) document.documentElement.classList.add('dark')
      eraEscuro = false
    }
    window.addEventListener('beforeprint', antes)
    window.addEventListener('afterprint', depois)
    return () => {
      window.removeEventListener('beforeprint', antes)
      window.removeEventListener('afterprint', depois)
    }
  }, [])
}
