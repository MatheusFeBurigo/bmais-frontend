// Aviso de censo do mesmo dia, antes de salvar (26/12/2026).
//
// Pedido do usuário: "quando eu subo um censo do mesmo dia, ele identifica isso e
// avisa o usuário que esse censo já foi subido hoje". O arquivo idêntico o servidor
// já barra; aqui é OUTRO arquivo do mesmo hospital, dia e operadora que já chegou
// (o censo exportado de novo, ou em outro formato). Só avisa: o arquivo de altas que
// chega depois do de internados também é do mesmo dia.
import type { CensoJaRecebido } from '../../services/censos.service'
import { ddmm, plural } from './comuns'

const estilos = `
.up-mesmo-dia{font-size:var(--t-sm);line-height:1.45;color:var(--ink);background:var(--warning-bg);border-radius:var(--r-xs);padding:7px 9px;display:grid;gap:3px}
.up-mesmo-dia ul{margin:0;padding-left:18px;display:grid;gap:1px;color:var(--ink-2)}
.up-mesmo-dia li{word-break:break-word}
`

/** "hoje às 08:12" ou "23/12 às 08:12", na hora de quem está vendo. */
function quando(iso?: string | null): string {
  const d = iso ? new Date(iso) : null
  if (!d || Number.isNaN(d.getTime())) return ''
  const hora = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  const dia = d.toDateString() === new Date().toDateString()
    ? 'hoje'
    : d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  return `${dia} às ${hora}`
}

export function AvisoMesmoDia({ recebidos, dataCenso }: {
  recebidos?: CensoJaRecebido[] | null
  /** O dia do censo que está sendo enviado; sem ele, o aviso fala de hoje. */
  dataCenso?: string | null
}) {
  if (!recebidos?.length) return null
  return (
    <div className="up-mesmo-dia" role="note">
      <style>{estilos}</style>
      <span>
        <strong>Já chegou censo {dataCenso ? `de ${ddmm(dataCenso)}` : 'de hoje'} deste hospital.</strong>{' '}
        Confira se não é o mesmo antes de salvar.
      </span>
      <ul>
        {recebidos.map((r, i) => (
          <li key={`${r.arquivo}-${i}`}>
            {r.arquivo}
            {quando(r.processado_em) && ` · ${quando(r.processado_em)}`}
            {r.operadoras?.length ? ` · ${r.operadoras.join(', ')}` : ''}
            {` · ${r.pacientes ?? 0} ${plural(r.pacientes ?? 0, 'paciente')}`}
          </li>
        ))}
      </ul>
    </div>
  )
}
