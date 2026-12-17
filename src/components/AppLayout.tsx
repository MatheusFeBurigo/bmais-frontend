import { useState, Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import { usePageHeaderValue } from './PageHeader'
import { LoadingState } from './ui'
import { AvisoPendencias } from './pendencias/AvisoPendencias'
import AvisoNovaVersao from './AvisoNovaVersao'
import AvisoNota from './chamados/AvisoNota'

// Layout persistente da área autenticada: Sidebar + topbar montam UMA vez e
// permanecem montados entre navegações. Só o miolo (<Outlet/>) troca por rota,
// então a barra lateral não pisca/reconstrói e o estado dela (scroll, listas
// abertas) sobrevive à troca de tela. O título/ações do topbar vêm do
// PageHeaderContext, alimentado por cada página via usePageHeader().
export default function AppLayout() {
  const { title, subtitle, actions } = usePageHeaderValue()

  // Estado de recolhimento da sidebar, persistido para não reiniciar a cada navegação.
  const [collapsed, setCollapsed] = useState(() => {
    return localStorage.getItem('bmais_sidebar_collapsed') === '1'
  })
  function toggleCollapsed() {
    setCollapsed((v) => {
      const next = !v
      localStorage.setItem('bmais_sidebar_collapsed', next ? '1' : '0')
      return next
    })
  }

  return (
    <div className={'app' + (collapsed ? ' is-collapsed' : '')}>
      <Sidebar collapsed={collapsed} onToggleCollapse={toggleCollapsed} />
      <main className="main">
        <div className="topbar">
          <div className="tb-title">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="tb-spacer" />
          {actions}
        </div>
        {/* Suspense restrito à área de conteúdo: o fallback do chunk lazy aparece
            só aqui, não cobrindo a Sidebar/topbar. minHeight sem 100vh para não
            empurrar a tela inteira. */}
        <div className="scope">
          {/* Deploy novo: avisa em qualquer tela até o usuário recarregar. Fora
              do Suspense para continuar visível enquanto uma tela carrega. */}
          <AvisoNovaVersao />
          {/* O que foi publicado por último, até a pessoa ler ou fechar. */}
          <AvisoNota />
          <Suspense fallback={<LoadingState style={{ minHeight: 360 }} />}>
            <Outlet />
          </Suspense>
        </div>
      </main>
      {/* Pendência nova para quem está logado: avisa em qualquer tela. */}
      <AvisoPendencias />
    </div>
  )
}
