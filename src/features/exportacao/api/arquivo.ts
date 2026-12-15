import { save } from '@tauri-apps/plugin-dialog'
import { writeTextFile } from '@tauri-apps/plugin-fs'
import { EH_DESKTOP } from '@/shared/lib/plataforma'

const FILTROS = [{ name: 'Planilha (CSV)', extensions: ['csv'] }]

/**
 * Salva um CSV. No desktop, pergunta onde e grava (o app só escreve no arquivo escolhido); no navegador, baixa.
 * Devolve false se a pessoa cancelar.
 */
export async function salvarCsv(nomeSugerido: string, conteudo: string): Promise<boolean> {
  if (EH_DESKTOP) {
    const caminho = await save({ title: 'Exportar', defaultPath: nomeSugerido, filters: FILTROS })
    if (!caminho) return false
    await writeTextFile(caminho, conteudo)
    return true
  }
  const url = URL.createObjectURL(new Blob([conteudo], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = nomeSugerido
  link.click()
  URL.revokeObjectURL(url)
  return true
}
