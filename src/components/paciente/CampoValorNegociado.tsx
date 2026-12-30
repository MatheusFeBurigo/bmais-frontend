// O valor do desconto ou da glosa negociada no evento adverso (29/12/2026), no
// relatório e na ficha. É opcional: quem finaliza nem sempre tem o número.
import { useId } from 'react'

export function CampoValorNegociado({ valor, onMudar, desabilitado, erro }: {
  valor: string
  onMudar: (v: string) => void
  desabilitado?: boolean
  erro?: string | null
}) {
  const id = useId()
  return (
    <>
      <label className="form-lbl" htmlFor={id}>Valor do desconto / glosa (R$)</label>
      <input id={id} className="bm-input" inputMode="decimal" autoComplete="off" maxLength={20}
             placeholder="Opcional" value={valor} disabled={desabilitado}
             aria-invalid={erro ? true : undefined} aria-describedby={erro ? `${id}-erro` : undefined}
             onChange={(e) => onMudar(e.target.value)} />
      {erro && <div id={`${id}-erro`} className="neg-erro" role="alert">{erro}</div>}
    </>
  )
}
