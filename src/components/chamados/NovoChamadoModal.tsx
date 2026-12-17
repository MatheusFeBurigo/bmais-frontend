// Modal "Novo chamado": o assunto, a primeira mensagem e os arquivos, juntos. Abrir
// só com o assunto obrigaria o suporte a perguntar qual é a dúvida antes de ajudar.
import { useRef, useState } from 'react'
import { Modal } from '../ui'
import { AnexosPendentes, BotaoAnexar } from './Anexos'
import { ASSUNTO_MAX, MENSAGEM_MAX } from './rotulos'
import { useAnexos, useColarPrint } from './useAnexos'

const rotulo = { display: 'block', marginBottom: 5, fontSize: 10, letterSpacing: '.1em', fontWeight: 600 as const }

// Mesmo piso do servidor (schemas.AbrirChamado).
const ASSUNTO_MIN = 3

interface Props {
  salvando: boolean
  erro: string
  onClose: () => void
  onAbrir: (assunto: string, mensagem: string, anexos: number[]) => void
}

export default function NovoChamadoModal({ salvando, erro, onClose, onAbrir }: Props) {
  const [assunto, setAssunto] = useState('')
  const [mensagem, setMensagem] = useState('')
  const [subindo, setSubindo] = useState(false)
  const anexos = useAnexos()
  const ocupado = salvando || subindo
  const campo = useRef<HTMLTextAreaElement>(null)
  useColarPrint(anexos.adicionar, campo, !ocupado)
  const pronto = assunto.trim().length >= ASSUNTO_MIN && mensagem.trim() !== ''

  async function abrir() {
    setSubindo(true)
    const ids = await anexos.enviar()
    setSubindo(false)
    if (ids) onAbrir(assunto.trim(), mensagem.trim(), ids)
  }

  return (
    <Modal
      title="Novo chamado"
      onClose={onClose}
      largura={520}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose} disabled={ocupado}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary" disabled={ocupado || !pronto}
            onClick={() => void abrir()}>
            {ocupado ? 'Abrindo…' : 'Abrir chamado'}
          </button>
        </>
      }
    >
      <div style={{ display: 'grid', gap: 12 }} {...anexos.zona}>
        <div>
          <label className="uppercase t-muted" style={rotulo} htmlFor="chm-assunto">Assunto</label>
          <input id="chm-assunto" className="bm-input" type="text" value={assunto} autoFocus
            maxLength={ASSUNTO_MAX} disabled={ocupado}
            onChange={(e) => setAssunto(e.target.value)} />
        </div>
        <div>
          <label className="uppercase t-muted" style={rotulo} htmlFor="chm-mensagem">Mensagem</label>
          <textarea ref={campo} id="chm-mensagem" className="bm-input chm-campo" rows={6} value={mensagem}
            maxLength={MENSAGEM_MAX} disabled={ocupado} placeholder="Você pode colar um print aqui"
            onChange={(e) => setMensagem(e.target.value)} />
        </div>
        <div><BotaoAnexar anexos={anexos} desabilitado={ocupado} comTexto /></div>
        <AnexosPendentes anexos={anexos} enviando={ocupado} />
        {erro && <p className="chm-erro" role="alert">{erro}</p>}
      </div>
    </Modal>
  )
}
