// O cartão aberto, por cima do quadro: quem organiza lê, responde e volta para a
// mesma coluna, sem trocar de tela.
import { useEffect, type ReactNode } from 'react'
import { useTravarScroll } from '../../lib/travarScroll'

export default function GavetaChamado({ rotulo, travada, onFechar, children }: {
  rotulo: string
  /** Há uma janela por cima dela: o Esc é dessa janela. */
  travada: boolean
  onFechar: () => void
  children: ReactNode
}) {
  useTravarScroll()
  useEffect(() => {
    // Na captura, antes de um menu aberto tratar o próprio Esc: com menu aberto, a
    // tecla fecha só o menu.
    const esc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || travada) return
      if (!document.querySelector('.menu-acoes-lista, .dd-painel')) onFechar()
    }
    document.addEventListener('keydown', esc, true)
    return () => document.removeEventListener('keydown', esc, true)
  }, [travada, onFechar])

  return (
    <>
      <div className="drawer-backdrop" onClick={onFechar} />
      <div className="drawer chm-gaveta" role="dialog" aria-modal="true" aria-label={rotulo}>{children}</div>
    </>
  )
}
