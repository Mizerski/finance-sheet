import { useState } from 'react'
import { ProcurarAtualizacao } from '@/features/atualizacao/components/ProcurarAtualizacao'
import { DialogNovidades } from '@/features/novidades/components/DialogNovidades'
import { NOVIDADES } from '@/features/novidades/constants/novidades'
import { novidadesAte } from '@/features/novidades/utils/novidades'
import { Forma } from '@/shared/components/Forma'
import { MaisDetalhes } from '@/shared/components/MaisDetalhes'
import { BOTAO, CAMADA, ROTULO, TITULO_DIALOG, VALOR_DESTAQUE } from '@/shared/lib/estilos'
import { EH_DESKTOP } from '@/shared/lib/plataforma'
import { cn } from '@/shared/lib/utils'
import { VERSAO_APP } from '@/shared/lib/versao'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Sparkles } from '@/shared/ui/icones'

const PROMESSAS = EH_DESKTOP
  ? [
      { titulo: 'Seus dados', texto: 'Ficam só neste computador, sem conta e sem nuvem.' },
      { titulo: 'Assistente', texto: 'Roda no seu computador; nenhuma conversa sai dele.' },
      { titulo: 'Cópia de segurança', texto: 'Em Mais → Backup, guarde um arquivo com tudo.' },
    ]
  : [{ titulo: 'Seus dados', texto: 'Ficam guardados na sua conta.' }]

const FEITO_COM = [
  { nome: 'Pixelarticons', papel: 'ícones', licenca: 'MIT' },
  { nome: 'Outfit e Inter', papel: 'letras', licenca: 'OFL' },
  { nome: 'llama.cpp', papel: 'motor do assistente', licenca: 'MIT' },
  { nome: 'Tauri e React', papel: 'base do app', licenca: 'MIT' },
]

interface DialogSobreProps {
  aberto: boolean
  onOpenChange: (aberto: boolean) => void
}

/** Sobre o app: a marca, a versão instalada (com procurar atualização no desktop), as novidades e onde ficam os dados. */
export function DialogSobre({ aberto, onOpenChange }: DialogSobreProps) {
  const [novidades, setNovidades] = useState(false)

  return (
    <>
      <Dialog open={aberto} onOpenChange={onOpenChange}>
        <DialogContent className={cn(CAMADA, 'max-h-[calc(100svh-2rem)] gap-4 overflow-y-auto sm:max-w-md')}>
          <DialogHeader>
            <DialogTitle className={TITULO_DIALOG}>Sobre</DialogTitle>
            <DialogDescription>Quanto dinheiro você vai ter em cada dia, de hoje até o fim do ano.</DialogDescription>
          </DialogHeader>

          <div className="flex items-center gap-4 border-2 border-contorno p-3">
            <span aria-hidden className="grid shrink-0 grid-cols-2 gap-1">
              <Forma forma="quadrado" cor="vermelho" className="size-5" />
              <Forma forma="circulo" cor="azul" className="size-5" />
              <Forma forma="triangulo" cor="amarelo" className="size-5" />
              <Forma forma="quarto" cor="tinta" className="size-5" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="font-heading text-lg leading-none font-extrabold uppercase">
                Projeção <span className="font-light">Financeira</span>
              </span>
              <span className={cn(ROTULO, 'text-muted-foreground')}>Versão instalada</span>
            </div>
            <span className={cn(VALOR_DESTAQUE, 'text-[2rem]')}>{VERSAO_APP}</span>
          </div>

          {EH_DESKTOP && <ProcurarAtualizacao />}

          <ul className="flex flex-col border-2 border-contorno">
            {PROMESSAS.map((p) => (
              <li key={p.titulo} className="border-b border-border px-3 py-2.5 text-sm last:border-b-0">
                <strong className="font-semibold">{p.titulo}.</strong> <span className="text-muted-foreground">{p.texto}</span>
              </li>
            ))}
          </ul>

          <MaisDetalhes rotulo="Feito com" rotuloAberto="Esconder">
            <ul className="flex flex-col text-sm">
              {FEITO_COM.map((f) => (
                <li key={f.nome} className="flex items-baseline justify-between gap-3 border-b border-border py-1.5 last:border-b-0">
                  <span>
                    <span className="font-medium">{f.nome}</span> <span className="text-muted-foreground">· {f.papel}</span>
                  </span>
                  <span className={cn(ROTULO, 'text-muted-foreground')}>{f.licenca}</span>
                </li>
              ))}
            </ul>
          </MaisDetalhes>

          <div className="flex justify-between gap-2 border-t-2 border-contorno pt-3">
            <Button type="button" variant="outline" className={BOTAO} onClick={() => setNovidades(true)}>
              <Sparkles />
              Ver novidades
            </Button>
            <Button type="button" className={BOTAO} onClick={() => onOpenChange(false)}>
              Fechar
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <DialogNovidades
        aberto={novidades}
        onOpenChange={setNovidades}
        versoes={novidadesAte(NOVIDADES, VERSAO_APP)}
        descricao="O que mudou em cada versão, da mais nova para a mais antiga."
      />
    </>
  )
}
