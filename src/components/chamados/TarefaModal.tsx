// A tarefa de quem atende, que não veio de chamado: criar e editar. Os detalhes são
// opcionais; depois de criada, o que for acontecendo entra como anotação.
import { useRef, useState } from 'react'
import { useConversa, useCriarTarefa, useEditarTarefa } from '../../hooks/useChamados'
import type { Chamado } from '../../services/chamados.service'
import { Modal } from '../ui'
import { AnexosPendentes, BotaoAnexar } from './Anexos'
import { ASSUNTO_MAX, MENSAGEM_MAX } from './rotulos'
import { useAnexos, useColarPrint } from './useAnexos'

// Mesmo piso do servidor (schemas.SalvarTarefaChamados).
const TITULO_MIN = 3

interface Props {
  /** A tarefa a editar; null = tarefa nova. */
  tarefa: Chamado | null
  onClose: () => void
  onSalva: () => void
}

export default function TarefaModal(props: Props) {
  const conversa = useConversa(props.tarefa?.id ?? null)
  // Os detalhes vêm com a conversa: aberto antes, o formulário salvaria sem eles.
  if (props.tarefa && !conversa.data) {
    return (
      <Modal title="Editar tarefa" onClose={props.onClose} sobreposta>
        <p className="t-muted">
          {conversa.isError ? 'Não foi possível abrir a tarefa. Tente de novo.' : 'Carregando…'}
        </p>
      </Modal>
    )
  }
  return <Formulario {...props} detalhesAtuais={conversa.data?.mensagens[0]?.texto ?? ''} />
}

function Formulario({ tarefa, detalhesAtuais, onClose, onSalva }: Props & { detalhesAtuais: string }) {
  const [titulo, setTitulo] = useState(tarefa?.assunto ?? '')
  const [detalhes, setDetalhes] = useState(detalhesAtuais)
  const [subindo, setSubindo] = useState(false)
  const anexos = useAnexos()
  const criar = useCriarTarefa()
  const editar = useEditarTarefa()
  const ocupado = subindo || criar.isPending || editar.isPending
  const pronto = titulo.trim().length >= TITULO_MIN
  const campo = useRef<HTMLTextAreaElement>(null)
  useColarPrint(anexos.adicionar, campo, !tarefa && !ocupado)

  async function salvar() {
    const dados = { titulo: titulo.trim(), detalhes: detalhes.trim() }
    if (tarefa) {
      editar.mutate({ id: tarefa.id, ...dados }, { onSuccess: onSalva })
      return
    }
    setSubindo(true)
    const ids = await anexos.enviar()
    setSubindo(false)
    if (ids) criar.mutate({ ...dados, anexos: ids }, { onSuccess: onSalva })
  }

  return (
    <Modal title={tarefa ? 'Editar tarefa' : 'Nova tarefa'} onClose={ocupado ? () => {} : onClose}
      largura={520} sobreposta
      footer={(
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={ocupado}>Cancelar</button>
          <button type="button" className="btn btn-primary" disabled={ocupado || !pronto}
            onClick={() => void salvar()}>
            {ocupado ? 'Salvando…' : tarefa ? 'Salvar' : 'Criar tarefa'}
          </button>
        </>
      )}>
      <div className="chm-form" {...(tarefa ? {} : anexos.zona)}>
        <div>
          <label className="nota-ed-rot" htmlFor="tarefa-titulo">Tarefa</label>
          <input id="tarefa-titulo" className="bm-input" type="text" value={titulo} autoFocus
            maxLength={ASSUNTO_MAX} disabled={ocupado} onChange={(e) => setTitulo(e.target.value)} />
        </div>
        <div>
          <label className="nota-ed-rot" htmlFor="tarefa-detalhes">Detalhes</label>
          <textarea ref={campo} id="tarefa-detalhes" className="bm-input chm-campo" rows={6} value={detalhes}
            maxLength={MENSAGEM_MAX} disabled={ocupado} placeholder={tarefa ? undefined : 'Você pode colar um print aqui'}
            onChange={(e) => setDetalhes(e.target.value)} />
        </div>
        {!tarefa && (
          <>
            <div><BotaoAnexar anexos={anexos} desabilitado={ocupado} comTexto /></div>
            <AnexosPendentes anexos={anexos} enviando={ocupado} />
          </>
        )}
        {(criar.isError || editar.isError) && (
          <p className="chm-erro" role="alert">Não foi possível salvar. Tente de novo.</p>
        )}
      </div>
    </Modal>
  )
}
