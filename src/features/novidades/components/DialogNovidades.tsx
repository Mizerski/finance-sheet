import { Forma } from '@/shared/components/Forma'
import { formatarData } from '@/shared/lib/datas'
import { BOTAO, CAMADA, RODAPE_DIALOG, ROTULO, TITULO_DIALOG } from '@/shared/lib/estilos'
import type { CorForma, TipoForma } from '@/shared/lib/formas'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import type { NovidadesDaVersao } from '../constants/novidades'

/** As formas da marca, uma por novidade, em rodízio: só decoração. */
const FORMAS: { forma: TipoForma; cor: CorForma }[] = [
  { forma: 'quadrado', cor: 'vermelho' },
  { forma: 'circulo', cor: 'azul' },
  { forma: 'triangulo', cor: 'amarelo' },
]

interface DialogNovidadesProps {
  aberto: boolean
  onOpenChange: (aberto: boolean) => void
  versoes: NovidadesDaVersao[]
  /** Frase abaixo do título: "desde a última vez" ao atualizar, ou o histórico todo no Sobre. */
  descricao: string
}

/** O que mudou no app, uma versão por bloco; só a lista rola. */
export function DialogNovidades({ aberto, onOpenChange, versoes, descricao }: DialogNovidadesProps) {
  return (
    <Dialog open={aberto} onOpenChange={onOpenChange}>
      <DialogContent className={cn(CAMADA, 'flex max-h-[calc(100svh-2rem)] flex-col gap-4 sm:max-w-lg')}>
        <DialogHeader>
          <DialogTitle className={TITULO_DIALOG}>Novidades</DialogTitle>
          <DialogDescription>{descricao}</DialogDescription>
        </DialogHeader>

        <div className="-mr-2 flex min-h-0 flex-col gap-4 overflow-y-auto pr-2">
          {versoes.map((versao) => (
            <section key={versao.versao} className="border-2 border-contorno">
              <h3 className={cn(ROTULO, 'flex items-baseline justify-between gap-2 border-b-2 border-contorno bg-muted px-3 py-2 font-semibold')}>
                <span className="tabular-nums">Versão {versao.versao}</span>
                {versao.data && <span className="font-medium text-muted-foreground tabular-nums">{formatarData(versao.data)}</span>}
              </h3>
              <ul>
                {versao.itens.map((item, i) => (
                  <li key={item.titulo} className="flex items-start gap-3 border-b border-border px-3 py-2.5 text-sm last:border-b-0">
                    <Forma {...FORMAS[i % FORMAS.length]} className="mt-1 size-3" />
                    <span>
                      <strong className="font-semibold">{item.titulo}.</strong>{' '}
                      <span className="text-muted-foreground">{item.texto}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <DialogFooter className={RODAPE_DIALOG}>
          <Button type="button" className={BOTAO} onClick={() => onOpenChange(false)}>
            Entendi
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
