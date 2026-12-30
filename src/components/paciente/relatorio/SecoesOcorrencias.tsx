// Miolo do bloco que não é lista: o evento adverso. O estado vem de
// `useDetalhesRelatorio` (via `form.completo`). A alta é o botão "Alta" do
// rodapé da modal, o mesmo do topo da ficha.
import { hojeISO } from '../../../lib/datas'
import { temValor } from '../../../lib/negociacaoEvento'
import { CampoValorNegociado } from '../CampoValorNegociado'
import { SelectNegociacaoEvento } from '../SelectNegociacaoEvento'
import type { DetalhesForm } from './useDetalhesRelatorio'

/** "Negociação finalizada" (17/12/2026) na prorrogação pausada: vale quando o
 *  relatório vale. Depois, muda-se na ficha. A do evento adverso diz também como
 *  terminou (29/12/2026) e vale do mesmo jeito. */
export function CaixaNegociacao({ marcada, onMudar, desabilitada }: {
  marcada: boolean
  onMudar: (v: boolean) => void
  desabilitada?: boolean
}) {
  return (
    <label className="rr-negociacao">
      <input type="checkbox" checked={marcada} disabled={desabilitada}
             onChange={(e) => onMudar(e.target.checked)} />
      Negociação finalizada
    </label>
  )
}

export function SecaoEventoAdverso({ c }: { c: DetalhesForm }) {
  const v = c.evento
  return (
    <div className="rr-g-evento">
      <label className="rr-campo">
        <span className="form-lbl">Data<span className="req">*</span></span>
        <input type="date" className="bm-input" value={v.data} max={hojeISO()}
               onChange={(e) => c.setEvento({ ...v, data: e.target.value })} />
      </label>
      <label className="rr-campo">
        <span className="form-lbl">O que aconteceu<span className="req">*</span></span>
        <input className="bm-input" maxLength={2000} value={v.descricao}
               onChange={(e) => c.setEvento({ ...v, descricao: e.target.value })} />
      </label>
      <label className="rr-campo">
        <span className="form-lbl">Negociação</span>
        <SelectNegociacaoEvento valor={v.negociacao} onMudar={(negociacao) => c.setEvento({ ...v, negociacao })} />
      </label>
      {temValor(v.negociacao) && (
        <div className="rr-campo rr-g-evento-valor">
          <CampoValorNegociado valor={v.valor} onMudar={(valor) => c.setEvento({ ...v, valor })} />
        </div>
      )}
    </div>
  )
}
