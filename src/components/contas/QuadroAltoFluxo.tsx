// Tarefas > aba Contas do Técnico 2 (Contas), 29/12/2026, chamado #43: as contas
// acima do valor do Controle de Alto Fluxo, dos hospitais dele. Concluir tira a
// conta da fila sem mudar a situação dela; quem concluiu pode reabrir. O card não
// abre a conta: a janela dela é da tela de Contas, que ainda não foi publicada.
import { Badge, LoadingState } from '../ui'
import { ColunaInfo } from '../kanban/ColunaInfo'
import { EmPartes } from '../kanban/VerMais'
import { useAltoFluxo, useMarcarAltoFluxo } from '../../hooks/useContas'
import type { ContaAltoFluxo } from '../../services/contas.service'
import { desdeQuando, reais } from './util'

const hoje = () => new Date().toLocaleDateString('sv-SE')

export function QuadroAltoFluxo({ onAviso }: { onAviso: (m: string) => void }) {
  const { data, isLoading, isError, error } = useAltoFluxo()
  const marcar = useMarcarAltoFluxo()

  if (isLoading) return <LoadingState label="Carregando as contas…" />
  if (isError || !data) return <div className="empty-state">{(error as Error)?.message || 'Não foi possível carregar as contas.'}</div>
  if (!data.disponivel) return <div className="empty-state">O Controle de Alto Fluxo ainda não está disponível.</div>

  const d = hoje()
  const colunas = [
    { key: 'abertas', titulo: 'Alto fluxo', cor: '#0F766E', itens: data.abertas,
      info: data.valor ? `Contas acima de ${reais(data.valor)} nos seus hospitais.` : 'Contas acima do valor definido pela gestão.',
      vazio: data.valor ? 'Nenhuma conta de alto fluxo.' : 'O valor do Controle de Alto Fluxo ainda não foi definido.' },
    { key: 'concluidas', titulo: 'Concluídas', cor: 'var(--success)', itens: data.concluidas,
      info: `Concluídas nos últimos ${data.dias_concluidas} dias.`, vazio: 'Nenhuma conta concluída.' },
  ]
  const acao = (c: ContaAltoFluxo, concluida: boolean) => marcar.mutate({ contaId: c.id, concluida }, {
    onSuccess: () => onAviso(concluida ? 'Conta concluída' : 'Conta reaberta'),
    onError: (e) => onAviso((e as Error).message || 'Não foi possível salvar. Tente de novo.'),
  })
  const gravando = (c: ContaAltoFluxo) => marcar.isPending && marcar.variables?.contaId === c.id

  return (
    <>
      <div className="kb-board" style={{ gridTemplateColumns: 'repeat(2, minmax(260px, 1fr))' }}>
        {colunas.map((col) => (
          <section className="kb-col" key={col.key} style={{ ['--kb-cor' as string]: col.cor }} aria-label={`${col.titulo}: ${col.itens.length}`}>
            <header className="kb-col-head">
              <div className="kb-col-title-row">
                <span className="kb-col-title">{col.titulo}</span>
                <ColunaInfo texto={col.info} />
                <span className="kb-col-count">{col.itens.length}</span>
              </div>
            </header>
            <div className="kb-col-body">
              <EmPartes>{col.itens.map((c) => (
                <div key={c.id} className="kb-card">
                  <div style={{ fontWeight: 600, color: 'var(--ink-2)' }}>{c.paciente || `Senha ${c.senha}`}</div>
                  <div className="t-muted" style={{ fontSize: 'var(--t-sm)', marginTop: 2 }}>{c.hospital_nome} · {c.operadora_nome}</div>
                  <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <Badge variant={c.concluida_em ? 'success' : 'warning'} dot>{reais(c.apresentado)}</Badge>
                    <span className="t-muted" style={{ fontSize: 'var(--t-sm)' }}>
                      {c.concluida_em ? `${c.concluida_por ?? 'Concluída'} · ${desdeQuando(c.concluida_em.slice(0, 10), d)}` : desdeQuando(c.data, d)}
                    </span>
                    {(!c.concluida_em || c.pode_reabrir) && (
                      <button type="button" className={`btn btn-sm ${c.concluida_em ? 'btn-ghost' : 'btn-outline'}`} style={{ marginLeft: 'auto' }}
                        disabled={gravando(c)} onClick={() => acao(c, !c.concluida_em)}>
                        {c.concluida_em ? 'Reabrir' : 'Concluir'}
                      </button>
                    )}
                  </div>
                </div>
              ))}</EmPartes>
              {col.itens.length === 0 && <div className="kb-empty">{col.vazio}</div>}
            </div>
          </section>
        ))}
      </div>
    </>
  )
}
