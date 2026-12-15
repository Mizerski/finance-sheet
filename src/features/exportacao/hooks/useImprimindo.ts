import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

/**
 * true enquanto a janela de impressão está aberta. A troca é aplicada na hora (`flushSync`), antes de o navegador
 * montar a folha, para a tela poder segurar o que depende da largura (a folha é mais estreita que a janela).
 */
export function useImprimindo(): boolean {
  const [imprimindo, setImprimindo] = useState(false)

  useEffect(() => {
    const antes = () => flushSync(() => setImprimindo(true))
    const depois = () => setImprimindo(false)
    window.addEventListener('beforeprint', antes)
    window.addEventListener('afterprint', depois)
    return () => {
      window.removeEventListener('beforeprint', antes)
      window.removeEventListener('afterprint', depois)
    }
  }, [])

  return imprimindo
}
