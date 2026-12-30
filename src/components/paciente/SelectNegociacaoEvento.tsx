// O campo Negociação do evento adverso, no relatório e na ficha (29/12/2026).
import { RESULTADOS_EVENTO, rotuloNegociacaoEvento, type NegociacaoEvento } from '../../lib/negociacaoEvento'

export function SelectNegociacaoEvento({ valor, onMudar, desabilitado, rotulo }: {
  valor: NegociacaoEvento
  onMudar: (v: NegociacaoEvento) => void
  desabilitado?: boolean
  /** Nome do campo para o leitor de tela, quando não há rótulo ao lado. */
  rotulo?: string
}) {
  return (
    <select className="bm-input bm-select" value={valor} disabled={desabilitado} aria-label={rotulo}
            onChange={(e) => onMudar(e.target.value as NegociacaoEvento)}>
      <option value="">{rotuloNegociacaoEvento('')}</option>
      {valor === 'finalizada' && <option value="finalizada">{rotuloNegociacaoEvento('finalizada')}</option>}
      {RESULTADOS_EVENTO.map((r) => <option key={r.key} value={r.key}>{r.opcao}</option>)}
    </select>
  )
}
