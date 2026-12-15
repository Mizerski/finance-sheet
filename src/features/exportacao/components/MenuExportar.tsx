import { useCallback, useState, type ComponentType } from 'react'
import { AvisoDesfazer, type Aviso } from '@/shared/components/AvisoDesfazer'
import { BOTAO, CAMADA, ROTULO } from '@/shared/lib/estilos'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Download, FileText, Printer } from '@/shared/ui/icones'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import { salvarCsv } from '../api/arquivo'

/** Um arquivo que a tela sabe montar; o conteúdo só é gerado quando a pessoa escolhe. */
export interface ArquivoParaExportar {
  rotulo: string
  /** O que vai dentro, numa linha ("Um dia por linha, de janeiro a dezembro"). */
  detalhe: string
  nome: string
  conteudo: () => string
}

interface MenuExportarProps {
  arquivos: ArquivoParaExportar[]
  /** O que sai na folha ao imprimir ("Os meses que estão na tela"). */
  detalheDaImpressao: string
  className?: string
}

/**
 * Botão "Exportar" do cabeçalho de uma tela: salva o que ela mostra num arquivo que o Excel abre (CSV) ou manda
 * imprimir (a janela do sistema também salva em PDF). Depois de salvar, avisa embaixo.
 */
export function MenuExportar({ arquivos, detalheDaImpressao, className }: MenuExportarProps) {
  const [aberto, setAberto] = useState(false)
  const [aviso, setAviso] = useState<Aviso | null>(null)
  const fecharAviso = useCallback(() => setAviso(null), [])

  const avisar = (mensagem: string) => setAviso((atual) => ({ id: (atual?.id ?? 0) + 1, mensagem }))

  async function exportar(arquivo: ArquivoParaExportar) {
    setAberto(false)
    try {
      const salvou = await salvarCsv(arquivo.nome, arquivo.conteudo())
      if (salvou) avisar('Arquivo salvo. Abra no Excel ou no Google Planilhas.')
    } catch {
      avisar('Não deu para salvar o arquivo. Tente em outra pasta.')
    }
  }

  function imprimir() {
    setAberto(false)
    window.setTimeout(() => window.print(), 200)
  }

  return (
    <>
      <Popover open={aberto} onOpenChange={setAberto}>
        <PopoverTrigger asChild>
          <Button variant="outline" className={cn(BOTAO, className)}>
            <Download aria-hidden />
            Exportar
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className={cn(CAMADA, 'w-80 max-w-[calc(100vw-2rem)] gap-0 p-0')}>
          <p className={cn(ROTULO, 'border-b-2 border-contorno px-3 py-2 font-semibold')}>Exportar</p>
          <ul className="flex flex-col py-1">
            {arquivos.map((arquivo) => (
              <Item key={arquivo.nome} icone={FileText} detalhe={arquivo.detalhe} onClick={() => exportar(arquivo)}>
                {arquivo.rotulo}
              </Item>
            ))}
            <Item icone={Printer} detalhe={detalheDaImpressao} onClick={imprimir}>
              Imprimir ou salvar em PDF
            </Item>
          </ul>
        </PopoverContent>
      </Popover>
      <AvisoDesfazer aviso={aviso} onFechar={fecharAviso} />
    </>
  )
}

interface ItemProps {
  icone: ComponentType<{ className?: string }>
  detalhe: string
  onClick: () => void
  children: string
}

/** Linha de 48px com ícone, nome e uma linha de detalhe, como as do menu Mais. */
function Item({ icone: Icone, detalhe, onClick, children }: ItemProps) {
  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className="group flex min-h-12 w-full items-center gap-3 px-3 py-1.5 text-left text-sm font-medium transition-colors duration-100 outline-none hover:bg-amarelo hover:text-tinta focus-visible:bg-amarelo focus-visible:text-tinta"
      >
        <Icone className="size-6 shrink-0" />
        <span className="flex min-w-0 flex-col">
          {children}
          <span className="text-xs font-normal text-muted-foreground group-hover:text-tinta group-focus-visible:text-tinta">{detalhe}</span>
        </span>
      </button>
    </li>
  )
}
