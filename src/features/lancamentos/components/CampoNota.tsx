import { Field, FieldLabel } from '@/shared/ui/field'
import { Textarea } from '@/shared/ui/textarea'
import { MAX_NOTA } from '../constants/textos'

interface CampoNotaProps {
  id: string
  /** '' = sem nota. */
  valor: string
  onChange: (nota: string) => void
}

/** Observação livre do lançamento ("comprei no Outback"); aparece na lista em itálico, entre aspas. */
export function CampoNota({ id, valor, onChange }: CampoNotaProps) {
  return (
    <Field>
      <FieldLabel htmlFor={id}>
        Nota <span className="font-normal text-muted-foreground">(opcional)</span>
      </FieldLabel>
      <Textarea
        id={id}
        rows={1}
        maxLength={MAX_NOTA}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Ex.: jantar de aniversário, presente da Ana"
        className="max-h-40 min-h-10"
      />
    </Field>
  )
}
