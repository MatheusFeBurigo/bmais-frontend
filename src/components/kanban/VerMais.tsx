// "Ver mais" no fim de uma coluna (17/12/2026): a coluna abre com os primeiros cards.
import { Children, useState, type ReactNode } from 'react'
import { CARDS_POR_COLUNA } from '../../services/kanban.service'

export function VerMais({ faltam, carregando = false, onClick }: {
  faltam: number
  carregando?: boolean
  onClick: () => void
}) {
  if (faltam <= 0) return null
  return (
    <button type="button" className="btn btn-outline btn-sm kb-ver-mais" disabled={carregando} onClick={onClick}>
      {carregando ? 'Carregando…' : `Ver mais (${faltam})`}
    </button>
  )
}

/** Os cards de uma coluna que chega inteira (Pendências, Senhas, Contas). */
export function EmPartes({ children }: { children: ReactNode }) {
  const [n, setN] = useState(CARDS_POR_COLUNA)
  const cards = Children.toArray(children)
  return (
    <>
      {cards.slice(0, n)}
      <VerMais faltam={cards.length - n} onClick={() => setN(n + CARDS_POR_COLUNA)} />
    </>
  )
}
