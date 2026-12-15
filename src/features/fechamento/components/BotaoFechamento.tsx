import { useState, type ReactNode } from 'react'
import type { DataISO } from '@/shared/lib/datas'
import { BOTAO } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Receipt } from '@/shared/ui/icones'
import { DialogFechamento } from './DialogFechamento'

interface BotaoFechamentoProps {
  /** O mês que a janela abre (qualquer dia dele). */
  mes: DataISO
  children: ReactNode
  className?: string
}

/** Botão que abre o fechamento de um mês; guarda só se a janela está aberta. */
export function BotaoFechamento({ mes, children, className }: BotaoFechamentoProps) {
  const [aberto, setAberto] = useState(false)
  return (
    <>
      <Button variant="outline" className={cn(BOTAO, className)} onClick={() => setAberto(true)}>
        <Receipt />
        {children}
      </Button>
      <DialogFechamento mes={mes} aberto={aberto} onOpenChange={setAberto} />
    </>
  )
}
