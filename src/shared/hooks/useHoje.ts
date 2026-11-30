import { useEffect, useState } from 'react'
import { paraDataISO, type DataISO } from '@/shared/lib/datas'

/** A data de hoje, que vira sozinha à meia-noite (o app desktop fica aberto na bandeja por dias). */
export function useHoje(): DataISO {
  const [hoje, setHoje] = useState(() => paraDataISO(new Date()))
  useEffect(() => {
    const id = window.setInterval(() => setHoje(paraDataISO(new Date())), 60_000)
    return () => window.clearInterval(id)
  }, [])
  return hoje
}
