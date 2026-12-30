// Seção "Desospitalização" da modal "Registrar relatório" (29/12/2026, chamado #33;
// antes, "Home care"), como a "Prorrogação": fechada até ser marcada; marcada, nada
// é obrigatório (marcar já registra). Vai no relatório e só vale com ele aprovado; o
// paciente segue internado.
import { resumoHomecare } from '../../lib/altaHomecare'
import { dataBR } from '../../lib/datas'
import type { HomecarePaciente, HomecareRelatorio } from '../../types/api'
import { PerguntasHomecare } from './PerguntasHomecare'
import { BlocoOpcional } from './relatorio/BlocoOpcional'
import type { FormRelatorio } from './useFormRelatorio'

export function SecaoHomecare({ form, vigente }: {
  form: FormRelatorio
  /** A solicitação que já vale (relatório aprovado mais recente), para lembrar. */
  vigente?: HomecarePaciente | null
}) {
  const hc = form.homecare
  if (!hc) return null
  return (
    <div className="rr-pilha">
      {vigente && !hc.ativo && (
        <span style={{ fontSize: 'var(--t-sm)', color: 'var(--muted)' }}>
          Último registro{vigente.data_visita ? `, visita de ${dataBR(vigente.data_visita)}` : ''}
          {resumoHomecare(vigente) ? `: ${resumoHomecare(vigente)}.` : '.'}
        </span>
      )}
      <BlocoOpcional titulo="Solicitação de Desospitalização" marcado={hc.ativo} onMarcar={hc.alternar}
                     desabilitado={form.salvando}>
        <PerguntasHomecare valor={hc.valores} onMudar={hc.mudar} desabilitado={form.salvando} />
      </BlocoOpcional>
    </div>
  )
}

/** A solicitação gravada num relatório, no card do relatório e no de aprovação. */
export function ResumoHomecare({ h }: { h: HomecareRelatorio }) {
  return (
    <div style={{
      marginTop: 6, padding: '6px 10px', borderRadius: 8, background: 'var(--success-bg)',
      fontSize: 'var(--t-sm)', color: 'var(--ink-2)', display: 'grid', gap: 2,
    }}>
      <b style={{ color: 'var(--success)' }}>Solicitação de Desospitalização</b>
      {resumoHomecare(h) && <span>{resumoHomecare(h)}</span>}
      {h.data_solicitacao && <span>Data da solicitação: {dataBR(h.data_solicitacao)}</span>}
      {h.observacoes && <span style={{ whiteSpace: 'pre-wrap' }}>{h.observacoes}</span>}
    </div>
  )
}
