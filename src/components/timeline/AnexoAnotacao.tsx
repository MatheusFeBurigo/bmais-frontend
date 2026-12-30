// O documento de uma anotação, no cartão da timeline (29/12/2026, chamado #36).
// O clique baixa. Quem não abre a ficha completa (analista) vê só o nome, como
// já é com o documento do relatório.
import { useState } from 'react'
import { Spinner } from '../ui'
import { useAuth } from '../../auth/AuthContext'
import { podeVerFichaPaciente } from '../../auth/permissions'
import { baixarAnexoComentario } from '../../services/internacao.service'

const Clipe = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
       strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="m21.44 11.05-9.19 9.19a6 6 0 0 1-8.49-8.49l8.57-8.57A4 4 0 1 1 18 8.84l-8.59 8.57a2 2 0 0 1-2.83-2.83l8.49-8.48" />
  </svg>
)

export function AnexoAnotacao({ eventoId, nome }: { eventoId: number; nome: string }) {
  const { role } = useAuth()
  const [baixando, setBaixando] = useState(false)
  const [erro, setErro] = useState(false)

  async function baixar() {
    setErro(false)
    setBaixando(true)
    try {
      await baixarAnexoComentario(eventoId, nome)
    } catch {
      setErro(true)
    } finally {
      setBaixando(false)
    }
  }

  const texto = <span className="tl-anexo-nome">{nome}</span>
  return (
    <>
      {podeVerFichaPaciente(role) ? (
        <button type="button" className="tl-anexo" title={`Baixar ${nome}`} disabled={baixando} onClick={baixar}>
          {baixando ? <Spinner size={12} /> : <Clipe />}{texto}
        </button>
      ) : (
        <span className="tl-anexo" title={nome}><Clipe />{texto}</span>
      )}
      {erro && (
        <div className="t-danger" role="alert" style={{ fontSize: 'var(--t-xs)', marginTop: 3 }}>
          Não foi possível baixar o documento.
        </div>
      )}
    </>
  )
}
