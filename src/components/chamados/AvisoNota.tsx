// Aviso de atualização publicada, em todas as telas: o título da nota mais nova,
// até a pessoa abrir ou fechar. Nota com mais de uma semana não avisa mais: quem
// volta de férias lê na Ajuda, sem faixa no alto de cada tela.
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { useNotasPublicadas } from '../../hooks/useNotas'
import { marcarNotaVista, notaVistaAte } from './notasVistas'
import { dataDaNota } from './rotulos'
import './notas.css'

const DIAS_DE_AVISO = 7
const ONDE_LER = '/ajuda?modulo=o-que-ha-de-novo'

export default function AvisoNota() {
  const { username, perfilCarregando } = useAuth()
  const { data } = useNotasPublicadas(!perfilCarregando)
  const { pathname, search } = useLocation()
  const [fechada, setFechada] = useState('')
  const nota = data?.notas[0]
  if (!nota || nota.publicada_em === fechada || nota.publicada_em <= notaVistaAte(username)) return null
  // Na própria lista da Ajuda o aviso repetiria o que está logo abaixo.
  if (pathname + search === ONDE_LER) return null
  if (Date.now() - new Date(nota.publicada_em).getTime() > DIAS_DE_AVISO * 86_400_000) return null

  const fechar = () => {
    marcarNotaVista(username, nota.publicada_em)
    setFechada(nota.publicada_em)
  }
  return (
    <div className="nota-aviso" role="status">
      <span className="nota-aviso-rot">Atualização publicada</span>
      <strong>{nota.titulo}</strong>
      <time dateTime={nota.publicada_em}>{dataDaNota(nota.publicada_em)}</time>
      <Link to={ONDE_LER} onClick={fechar}>Ver o que mudou</Link>
      <button type="button" onClick={fechar} aria-label="Fechar o aviso" title="Fechar">✕</button>
    </div>
  )
}
