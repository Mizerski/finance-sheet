import { ErroDeLeitura, MAX_MOVIMENTOS, type ExtratoLido } from '../model/extrato'
import { lerCsv } from './csv'
import { lerOfx, pareceOfx } from './ofx'

/** Texto do arquivo: UTF-8 ou, se não for (extrato antigo de banco), Windows-1252, para os acentos não virarem "�". */
export function decodificar(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder('windows-1252').decode(bytes)
  }
}

/** Lê o extrato pelo conteúdo (OFX ou CSV), não pela extensão; recusa arquivo grande demais para revisar. */
export function lerExtrato(texto: string): ExtratoLido {
  const extrato = pareceOfx(texto) ? lerOfx(texto) : lerCsv(texto)
  if (extrato.movimentos.length > MAX_MOVIMENTOS) {
    throw new ErroDeLeitura(
      `Este arquivo tem ${extrato.movimentos.length} movimentos. Baixe um período menor no banco (até ${MAX_MOVIMENTOS} por vez).`,
    )
  }
  return extrato
}
