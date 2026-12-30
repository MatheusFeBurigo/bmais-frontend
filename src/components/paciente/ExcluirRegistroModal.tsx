// Excluir uma anotação ou um relatório duplicado da ficha (29/12/2026, chamado
// #35 da Dra. Érika). O motivo é obrigatório: fica em Movimentações com o nome de
// quem excluiu. Erro do servidor aparece aqui dentro, com o motivo preservado.
import { useState } from 'react'
import { ConfirmarModal } from '../ConfirmarModal'
import { useExcluirRegistro } from '../../hooks/useInternacao'

const MAX = 300

export interface RegistroExcluir {
  tipo: 'anotacao' | 'relatorio'
  id: number
  /** O relatório já valia: excluir muda o paciente. */
  valia?: boolean
}

export function ExcluirRegistroModal({ internacaoId, registro, onFechar, onExcluido }: {
  internacaoId: number
  registro: RegistroExcluir
  onFechar: () => void
  onExcluido: () => void
}) {
  const [motivo, setMotivo] = useState('')
  const excluir = useExcluirRegistro(internacaoId)
  const relatorio = registro.tipo === 'relatorio'

  return (
    <ConfirmarModal
      titulo={relatorio ? 'Excluir relatório' : 'Excluir anotação'}
      confirmar="Excluir"
      perigo
      sobreposta
      ocupado={excluir.isPending}
      podeConfirmar={motivo.trim().length > 0}
      onCancelar={onFechar}
      onConfirmar={() => excluir.mutate({ ...registro, motivo: motivo.trim() }, { onSuccess: onExcluido })}
    >
      {relatorio && registro.valia && (
        <span>A última visita, a prorrogação e a negociação voltam ao que eram sem este relatório.</span>
      )}
      <div style={{ display: 'grid', gap: 6 }}>
        <label className="form-lbl" htmlFor="excluir-motivo">
          Motivo<span className="req">*</span>
        </label>
        <textarea
          id="excluir-motivo" className="bm-input" rows={3} autoFocus maxLength={MAX}
          style={{ resize: 'vertical', fontFamily: 'inherit' }}
          disabled={excluir.isPending}
          value={motivo} onChange={(e) => setMotivo(e.target.value)}
        />
      </div>
      {excluir.isError && (
        <div className="t-danger" role="alert" style={{ fontSize: 'var(--t-sm)' }}>
          {excluir.error instanceof Error && excluir.error.message
            ? excluir.error.message : 'Não foi possível excluir. Tente de novo.'}
        </div>
      )}
    </ConfirmarModal>
  )
}
