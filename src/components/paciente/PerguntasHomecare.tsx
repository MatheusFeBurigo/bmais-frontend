// Os campos da "Solicitação de Desospitalização" (29/12/2026, chamado #33), no
// lugar das perguntas de home care: tipo e motivo, com o texto de "Outros", a data
// e as observações. Nenhum é obrigatório, e todos abrem em branco.
import {
  MOTIVOS_SOLICITACAO, OUTROS, TIPOS_SOLICITACAO, type RascunhoHomecare,
} from '../../lib/altaHomecare'
import { hojeISO } from '../../lib/datas'

export function PerguntasHomecare({ valor, onMudar, desabilitado }: {
  valor: RascunhoHomecare
  onMudar: (v: RascunhoHomecare) => void
  desabilitado?: boolean
}) {
  const mudar = (campo: keyof RascunhoHomecare, v: string) => onMudar({ ...valor, [campo]: v })
  // "Outros" abre o texto logo abaixo da lista.
  const lista = (campo: 'tipo' | 'motivo', rotulo: string,
                 opcoes: readonly { key: string; label: string }[]) => (
    <div className="rr-pilha" style={{ gap: 8 }}>
      <label className="rr-campo">
        <span className="form-lbl">{rotulo}</span>
        <select className="bm-input bm-select" value={valor[campo]} disabled={desabilitado}
                onChange={(e) => mudar(campo, e.target.value)}>
          <option value="">Não informado</option>
          {opcoes.map((o) => <option key={o.key} value={o.key}>{o.label}</option>)}
        </select>
      </label>
      {valor[campo] === OUTROS && (
        <div className="rr-campo">
          <input className="bm-input" maxLength={200} placeholder="Qual?" aria-label={`${rotulo}: qual?`}
                 value={valor[`${campo}_outro`]} disabled={desabilitado}
                 onChange={(e) => mudar(`${campo}_outro`, e.target.value)} />
        </div>
      )}
    </div>
  )
  return (
    <div className="rr-pilha">
      <div className="rr-g2 rr-g-topo">
        {lista('tipo', 'Tipo de solicitação', TIPOS_SOLICITACAO)}
        {lista('motivo', 'Motivo da solicitação', MOTIVOS_SOLICITACAO)}
      </div>
      <div className="rr-g2">
        <label className="rr-campo">
          <span className="form-lbl">Data da solicitação</span>
          <input type="date" className="bm-input" max={hojeISO()} value={valor.data_solicitacao}
                 disabled={desabilitado} onChange={(e) => mudar('data_solicitacao', e.target.value)} />
        </label>
      </div>
      <label className="rr-campo">
        <span className="form-lbl">Observações</span>
        <textarea className="bm-input" rows={3} maxLength={2000} value={valor.observacoes}
                  style={{ resize: 'vertical', fontFamily: 'inherit' }} disabled={desabilitado}
                  onChange={(e) => mudar('observacoes', e.target.value)} />
      </label>
    </div>
  )
}
