// Card "Negociação" da ficha (17/12/2026): a negociação do evento adverso e da
// prorrogação pausada terminou? É o que os dois filtros da Visão Geral mostram,
// com o paciente internado ou de alta.
//
// Só aparece para quem tem uma das duas ocorrências. Marca quem pausa e retoma a
// prorrogação (`controlarProrrogacao`), na própria área; os demais só leem. Um
// evento adverso novo, ou uma pausa nova, volta a ficar em aberto.
import { useMarcarNegociacao } from '../../hooks/useKanban'
import { dataBR } from '../../lib/datas'
import type { InternacaoDados, NegociacaoOcorrencia } from '../../types/api'

const ROTULO: Record<NegociacaoOcorrencia['ocorrencia'], string> = {
  evento_adverso: 'Evento adverso',
  prorrogacao_pausada: 'Prorrogação pausada',
}

const estilos = `
.neg-lista{display:grid;gap:10px}
.neg-item{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.neg-nome{font-weight:600;color:var(--ink)}
.neg-quem{font-size:var(--t-xs);color:var(--muted);margin-top:2px}
.neg-check{display:inline-flex;align-items:center;gap:7px;font-size:var(--t-sm);color:var(--ink-2);cursor:pointer}
.neg-check input{width:16px;height:16px;margin:0;accent-color:var(--primary);cursor:inherit}
.neg-check.ocupado{opacity:.6;cursor:default}
`

export function CardNegociacao({ d, podeEditar, onAviso }: {
  d: InternacaoDados
  podeEditar: boolean
  onAviso: (msg: string) => void
}) {
  const marcar = useMarcarNegociacao(d.id)
  const itens = d.negociacoes ?? []
  if (!itens.length) return null

  return (
    <div className="card" style={{ flexShrink: 0 }}>
      <style>{estilos}</style>
      <div className="card-header"><div className="card-title">Negociação</div></div>
      <div className="card-body neg-lista">
        {itens.map((n) => (
          <div key={n.ocorrencia} className="neg-item">
            <div>
              <div className="neg-nome">{ROTULO[n.ocorrencia]}</div>
              {n.finalizada && n.em && (
                <div className="neg-quem">Finalizada em {dataBR(n.em)}{n.por ? ` por ${n.por}` : ''}</div>
              )}
            </div>
            {podeEditar ? (
              <label className={`neg-check${marcar.isPending ? ' ocupado' : ''}`}>
                <input
                  type="checkbox"
                  checked={marcar.isPending && marcar.variables.ocorrencia === n.ocorrencia
                    ? marcar.variables.finalizada : n.finalizada}
                  disabled={marcar.isPending}
                  onChange={(e) => {
                    const finalizada = e.target.checked
                    marcar.mutate({ ocorrencia: n.ocorrencia, finalizada }, {
                      onSuccess: () => onAviso(finalizada ? '✓ Negociação finalizada' : '✓ Negociação reaberta'),
                      onError: (err) => onAviso((err as Error).message),
                    })
                  }}
                />
                Negociação finalizada
              </label>
            ) : (
              <span className={`badge ${n.finalizada ? 'success' : 'muted'}`}>{n.finalizada ? 'Finalizada' : 'Em aberto'}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
