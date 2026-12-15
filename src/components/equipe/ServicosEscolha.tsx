// Escolha dos serviços que o auditor presta e, no de Senhas, em que tipo de dia
// (01/12/2026, pedido do usuário: Operações diz onde e o que o auditor faz).
//
// Serviço é um VALOR que se liga e desliga, não um estado: botões com aria-pressed,
// e o marcado leva o ✓ além da cor (UI UX Pro Max: "compact label semantics" e
// "color is not the only indicator"). O ícone tem lugar fixo nos dois estados, para o
// botão não mudar de largura ao marcar ("stable interaction states").
import type { TipoDia } from '../../services/postos.service'
import { SERVICOS_POSTO, TIPOS_DIA_OPCOES, ordenarServicos } from './servicosPosto'

const Marcado = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <circle cx="12" cy="12" r="9" fill="currentColor" stroke="none" opacity=".16" />
    <path d="m8 12.5 2.6 2.6L16 9.6" />
  </svg>
)
const Livre = (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" opacity=".55" />
  </svg>
)

export function ServicosEscolha({ valor, onChange, disabled, rotuloId }: {
  valor: string[]
  onChange: (codigos: string[]) => void
  disabled?: boolean
  /** id do rótulo visível do grupo (aria-labelledby). */
  rotuloId: string
}) {
  return (
    <div className="ops-servs" role="group" aria-labelledby={rotuloId}>
      {SERVICOS_POSTO.map((s) => {
        const on = valor.includes(s.codigo)
        return (
          <button key={s.codigo} type="button" className="ops-serv-opc" aria-pressed={on} disabled={disabled}
            onClick={() => onChange(on ? valor.filter((c) => c !== s.codigo) : ordenarServicos([...valor, s.codigo]))}>
            {on ? Marcado : Livre}
            {s.nome}
          </button>
        )
      })}
    </div>
  )
}

/** Em que dias o posto de Senhas vale: todo dia, só no dia útil ou só no fim de semana e feriado. */
export function TipoDiaEscolha({ valor, onChange, disabled, rotuloId }: {
  valor: TipoDia | ''
  onChange: (v: TipoDia | '') => void
  disabled?: boolean
  rotuloId: string
}) {
  return (
    <div className="ops-seg" role="group" aria-labelledby={rotuloId}>
      {TIPOS_DIA_OPCOES.map(([v, t]) => (
        <button key={v || 'todos'} type="button" className={`ops-seg-btn${valor === v ? ' active' : ''}`}
          aria-pressed={valor === v} disabled={disabled} onClick={() => onChange(v)}>
          {t}
        </button>
      ))}
    </div>
  )
}
