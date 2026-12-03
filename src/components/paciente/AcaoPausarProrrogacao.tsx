// "Pausar prorrogação" / "Retomar prorrogação" no topo da ficha (08/10/2026).
//
// Só aparece depois que a prorrogação passou a valer, isto é, depois que o
// relatório com o pedido foi registrado (e aprovado, no caso do operacional):
// "o pausar prorrogação só deve aparecer quando eu registrar o relatório". Saiu
// da modal "Registrar relatório". É o único lugar de pausar/retomar desde que a
// coluna "Em prorrogação" saiu de Tarefas (12/10/2026): admin, operacional e,
// desde 03/12/2026, técnico (`controlarProrrogacao`).
//
// Pausa por período (03/12/2026): pausar pede a partir de quando, e retomar pede
// quando a prorrogação volta a contar. A pausa vai até a véspera da volta.
import { useState } from 'react'
import { usePausarProrrogacao } from '../../hooks/useKanban'
import { dataBR, hojeISO } from '../../lib/datas'
import type { InternacaoDados } from '../../types/api'
import { Modal } from '../ui'

const estilos = `
.btn-pausa{gap:6px;color:var(--caution);border-color:color-mix(in srgb,var(--caution) 45%,transparent);font-weight:600}
.btn-pausa:hover:not(:disabled){background:var(--caution-bg);border-color:var(--caution)}
`

export function AcaoPausarProrrogacao({ d, onFeito }: {
  d: InternacaoDados
  onFeito: (msg: string) => void
}) {
  const pausar = usePausarProrrogacao()
  const [aberta, setAberta] = useState(false)
  const [data, setData] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  // Prorrogação valendo: ativa, no último dia ou pausada. A que terminou não
  // tem o que pausar. A pausa marcada no relatório sem prorrogação em curso
  // (03/12/2026) só oferece o retomar.
  const pausaSemPeriodo = !d.prorrogacao_ate && Boolean(d.prorrogacao_pausada)
  const vigente = (Boolean(d.prorrogacao_ate)
    && ['ativa', 'termina_hoje', 'pausada'].includes(d.prorrogacao_situacao ?? '')) || pausaSemPeriodo
  if (!vigente) return null
  const pausada = d.prorrogacao_situacao === 'pausada' || pausaSemPeriodo
  const emCurso = (d.prorrogacao_pausas ?? []).find((p) => !p.fim)

  function abrir() {
    setData(hojeISO())
    setErro(null)
    setAberta(true)
  }

  function confirmar() {
    if (!data) {
      setErro(pausada ? 'Informe quando a prorrogação volta a contar.' : 'Informe a partir de quando a prorrogação ficou pausada.')
      return
    }
    pausar.mutate({ internacaoId: d.id, pausada: !pausada, data }, {
      onSuccess: () => {
        setAberta(false)
        onFeito(pausada ? '✓ Prorrogação retomada' : '✓ Prorrogação pausada')
      },
      onError: (e) => setErro((e as Error).message),
    })
  }

  return (
    <>
      <style>{estilos}</style>
      <button
        type="button"
        className="btn btn-outline btn-sm btn-pausa"
        disabled={pausar.isPending}
        title={pausada ? 'Volta a contar a prorrogação' : 'Para de contar a prorrogação até retomar'}
        onClick={abrir}
      >
        {pausada ? (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z" /></svg>
        ) : (
          <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" /></svg>
        )}
        {pausada ? 'Retomar prorrogação' : 'Pausar prorrogação'}
      </button>
      {aberta && (
        <Modal
          title={pausada ? 'Retomar prorrogação' : 'Pausar prorrogação'}
          onClose={() => setAberta(false)}
          footer={(
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setAberta(false)}
                      disabled={pausar.isPending}>Cancelar</button>
              <button type="button" className="btn btn-primary" onClick={confirmar} disabled={pausar.isPending}>
                {pausada ? 'Retomar' : 'Pausar'}
              </button>
            </>
          )}
        >
          <div style={{ display: 'grid', gap: 10 }}>
            {pausada && emCurso && (
              <p style={{ margin: 0, color: 'var(--ink-2)' }}>
                Pausada desde {dataBR(emCurso.inicio)}. A pausa vai até a véspera do dia em que a prorrogação
                volta a contar.
              </p>
            )}
            <label className="rr-campo" style={{ display: 'grid', gap: 4, maxWidth: 220 }}>
              <span className="form-lbl">{pausada ? 'Volta a contar em' : 'Pausada a partir de'}</span>
              <input type="date" className="bm-input" value={data} autoFocus
                     onChange={(e) => { setData(e.target.value); setErro(null) }} />
            </label>
            {erro && <p role="alert" style={{ margin: 0, color: 'var(--danger)' }}>{erro}</p>}
          </div>
        </Modal>
      )}
    </>
  )
}
