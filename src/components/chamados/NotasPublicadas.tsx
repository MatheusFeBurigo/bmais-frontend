// O que foi publicado, no alto de "O que há de novo" da Ajuda: a mais nova
// primeiro. Sem nota nenhuma, a seção não aparece.
import { useEffect, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import { useNotasPublicadas } from '../../hooks/useNotas'
import NotaCartao from './NotaCartao'
import { marcarNotaVista } from './notasVistas'

const DE_INICIO = 3

export default function NotasPublicadas() {
  const { username } = useAuth()
  const { data } = useNotasPublicadas()
  const [todas, setTodas] = useState(false)
  const notas = data?.notas ?? []
  const maisNova = notas[0]?.publicada_em

  // Quem está lendo a lista já viu: o aviso das telas não precisa repetir.
  useEffect(() => { if (maisNova) marcarNotaVista(username, maisNova) }, [username, maisNova])

  if (notas.length === 0) return null
  return (
    <section className="notas-pub" aria-labelledby="notas-pub-t">
      <h3 id="notas-pub-t">Publicado agora</h3>
      {(todas ? notas : notas.slice(0, DE_INICIO)).map((n) => (
        <NotaCartao key={n.id} titulo={n.titulo} texto={n.texto} publicadaEm={n.publicada_em} />
      ))}
      {!todas && notas.length > DE_INICIO && (
        <button type="button" className="aj-link" onClick={() => setTodas(true)}>
          Ver as {notas.length - DE_INICIO} anteriores
        </button>
      )}
    </section>
  )
}
