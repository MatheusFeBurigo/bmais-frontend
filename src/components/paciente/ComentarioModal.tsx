// Comentário na ficha do paciente (22/12/2026, chamado da Dra. Érika, técnico).
// O texto vai para a timeline, com quem escreveu, o dia e a hora. Só a equipe
// interna lê: médico e enfermeiro não acessam a timeline, e a impressão da
// internação não a leva.
//
// Erro do servidor aparece aqui dentro e a modal continua aberta: fechar
// perderia o que foi digitado.
import { useState } from 'react'
import { Modal, Spinner } from '../ui'
import { useRegistrarComentario } from '../../hooks/useInternacao'
import { CampoAnexoRelatorio } from './CampoAnexoRelatorio'
import { erroDoAnexo } from './useFormRelatorio'

const MAX = 2000

export function ComentarioModal({ internacaoId, onFechar, onRegistrado }: {
  internacaoId: number
  onFechar: () => void
  onRegistrado: () => void
}) {
  const [texto, setTexto] = useState('')
  // Documento opcional (29/12/2026, chamado #36): o mesmo campo do relatório.
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [erroArquivo, setErroArquivo] = useState<string | null>(null)
  const registrar = useRegistrarComentario(internacaoId)
  const salvando = registrar.isPending
  const pronto = texto.trim().length > 0

  function escolher(f: File | null) {
    const erro = f ? erroDoAnexo(f) : null
    setErroArquivo(erro)
    // Arquivo recusado não tira o que já estava escolhido.
    if (!erro) setArquivo(f)
  }

  function confirmar() {
    if (!pronto || salvando) return
    registrar.mutate({ texto: texto.trim(), arquivo }, { onSuccess: onRegistrado })
  }

  return (
    <Modal
      title="Registrar Anotação"
      onClose={salvando ? () => {} : onFechar}
      footer={
        <>
          <button type="button" className="btn btn-outline btn-sm" disabled={salvando} onClick={onFechar}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary btn-sm" disabled={salvando || !pronto}
                  onClick={confirmar}>
            {salvando && <Spinner size={12} />}
            Registrar
          </button>
        </>
      }
    >
      <div style={{ display: 'grid', gap: 8 }}>
        <label className="form-lbl" htmlFor="ficha-comentario">
          Anotação<span className="req">*</span>
        </label>
        <textarea
          id="ficha-comentario" className="bm-input" rows={5} autoFocus maxLength={MAX}
          style={{ resize: 'vertical', fontFamily: 'inherit' }}
          disabled={salvando}
          value={texto} onChange={(e) => setTexto(e.target.value)}
          // Ctrl+Enter registra, como a anotação do censo.
          onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) confirmar() }}
        />
        <CampoAnexoRelatorio comRotulo={false}
                             form={{ anexo: { arquivo, erro: erroArquivo, escolher }, salvando }} />
        <div className="t-muted" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 'var(--t-sm)' }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
          Só a equipe interna vê.
        </div>
        {registrar.isError && (
          <div className="t-danger" role="alert" style={{ fontSize: 'var(--t-sm)' }}>
            {registrar.error instanceof Error && registrar.error.message
              ? registrar.error.message : 'Não foi possível registrar. Tente de novo.'}
          </div>
        )}
      </div>
    </Modal>
  )
}
