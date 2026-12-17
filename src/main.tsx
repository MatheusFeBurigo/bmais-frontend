import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import './styles/design-system.css'
import App from './App.tsx'
import { ApiError } from './api/client'
import { AuthProvider } from './auth/AuthContext'
import { aoFalharCarregamento } from './lib/versaoApp'

// Um pedaço da tela que não carrega depois de um deploy (o arquivo da versão
// velha já não existe): recarrega para a versão nova em vez de deixar a tela em
// branco, se não houver trabalho aberto. Ver lib/versaoApp.ts.
window.addEventListener('vite:preloadError', (e) => {
  if (aoFalharCarregamento()) e.preventDefault()
})

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Uma nova tentativa só para falha de rede ou do servidor: repetir um pedido
      // recusado (sessão terminada, sem acesso) só dobra as chamadas.
      retry: (vezes, e) => vezes < 1 && !(e instanceof ApiError && e.status < 500),
      refetchOnWindowFocus: false,
      // Sem staleTime o React Query considera todo dado "velho" na hora e refaz o
      // request a cada navegação — causando o "pisca" e recarregamento ao trocar
      // de tela. 60s deixa os dados servidos do cache instantaneamente ao renavegar.
      staleTime: 60_000,
      // Mantém o dado em cache por 5 min após a tela desmontar, para voltar sem refetch.
      gcTime: 5 * 60_000,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
)
