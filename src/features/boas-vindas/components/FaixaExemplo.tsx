import { Forma } from '@/shared/components/Forma'
import { BOTAO, ROTULO } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { useModoExemplo } from '../context/exemplo-context'

/**
 * Aviso de que a tela mostra dados inventados, com a saída. Fica no topo de todas as telas (preso, a partir de 64rem)
 * enquanto o exemplo está ligado: é um alerta, então nunca some.
 */
export function FaixaExemplo() {
  const exemplo = useModoExemplo()
  if (!exemplo.ativo) return null

  return (
    <div
      role="status"
      className="-mx-4 -mt-5 mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 border-b-2 border-contorno bg-tinta px-4 py-2 text-papel lg:sticky lg:top-0 lg:z-30"
    >
      <Forma forma="circulo" cor="amarelo" className="size-3" />
      <span className={cn(ROTULO, 'font-semibold')}>Dados de exemplo</span>
      <span className="order-last basis-full text-sm sm:order-none sm:min-w-0 sm:flex-1 sm:basis-0">
        Nada aqui é seu e nada fica salvo. Mexa à vontade.
      </span>
      <Button variant="outline" className={cn(BOTAO, 'ml-auto h-8 text-foreground')} onClick={exemplo.sair}>
        Sair do exemplo
      </Button>
    </div>
  )
}
