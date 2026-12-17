// Tela de Chamados: dúvidas de quem usa a plataforma, respondidas pelo suporte.
//
// A mesma tela serve os dois lados da conversa, cada um no seu endereço (ver
// RotaChamados em App.tsx). Quem atende (administrador) chega pelo item
// "Chamados" do menu Sistema, em /chamados. Os demais chegam pela Ajuda, em
// /ajuda/chamados, e a barra lateral segue no modo Ajuda. Cada pessoa vê os
// próprios chamados, e o suporte vê os de todos. Essa regra é do servidor
// (application/chamados.py); aqui só se lê `atende` para saber o que mostrar.
//
// Quem atende tem três abas (17/12/2026, pedido do usuário): as conversas, o
// quadro por etapa do trabalho, com os chamados e as tarefas que ele mesmo cria, e
// as notas de atualização, que contam a todos o que foi publicado. Os demais só têm
// as conversas, onde leem a etapa dos próprios chamados.
//
// A página orquestra: a aba, o chamado aberto e o "novo" vivem na URL (?ver=,
// ?chamado= e ?novo=1), para o atalho da Ajuda abrir direto no formulário e para o
// endereço de uma conversa poder ser copiado. No quadro, o aberto é uma gaveta.
import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePageHeader } from '../components/PageHeader'
import Toast from '../components/Toast'
import { ConfirmarModal } from '../components/ConfirmarModal'
import { Dropdown } from '../components/Dropdown'
import MenuAcoes from '../components/MenuAcoes'
import Tabs from '../components/Tabs'
import Conversa from '../components/chamados/Conversa'
import GavetaChamado from '../components/chamados/GavetaChamado'
import ListaChamados, { type FiltroChamados } from '../components/chamados/ListaChamados'
import ListaNotas from '../components/chamados/ListaNotas'
import NotaEditor from '../components/chamados/NotaEditor'
import NovoChamadoModal from '../components/chamados/NovoChamadoModal'
import Quadro from '../components/chamados/Quadro'
import TarefaModal from '../components/chamados/TarefaModal'
import { ETAPAS, etapaDe } from '../components/chamados/rotulos'
import {
  useAbrirChamado, useCancelarChamado, useChamados, useConversa, useEncerrarChamado,
  useMoverChamado, useReabrirChamado, useResponderChamado,
} from '../hooks/useChamados'
import { useNotasTodas } from '../hooks/useNotas'
import type { Chamado, EtapaChamado } from '../services/chamados.service'
import type { CartaoDaNota, NotaAtualizacao } from '../services/notas.service'
import '../components/chamados/chamados.css'

const IconBalao = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.6A8 8 0 1 1 21 12Z" /></svg>
)

const IconMais = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 5v14M5 12h14" /></svg>
)

type Aba = 'conversas' | 'quadro' | 'notas'

const enderecoNoQuadro = (id: number) => `?ver=quadro&chamado=${id}`
// A tarefa só existe no quadro; o chamado se lê na conversa dele.
const enderecoDaOrigem = (c: { id: number; interno?: boolean }) =>
  c.interno ? enderecoNoQuadro(c.id) : `?chamado=${c.id}`

export default function Chamados() {
  const [params, setParams] = useSearchParams()
  const idBruto = Number(params.get('chamado'))
  const abertoId = Number.isInteger(idBruto) && idBruto > 0 ? idBruto : null
  const criando = params.get('novo') === '1'

  const lista = useChamados()
  const conversa = useConversa(abertoId)
  const abrir = useAbrirChamado()
  const responder = useResponderChamado()
  const encerrar = useEncerrarChamado()
  const cancelar = useCancelarChamado()
  const reabrir = useReabrirChamado()
  const mover = useMoverChamado()

  const [filtro, setFiltro] = useState<FiltroChamados>('abertos')
  const [aviso, setAviso] = useState('')
  const [erroNovo, setErroNovo] = useState('')
  // O chamado a cancelar ou a tarefa a excluir, à espera da confirmação.
  const [cancelando, setCancelando] = useState<Chamado | null>(null)
  const [editandoTarefa, setEditandoTarefa] = useState<Chamado | null>(null)
  // A nota aberta no editor: a que já existe, ou uma nova com estes cartões.
  const [editando, setEditando] = useState<{ nota: NotaAtualizacao | null; cartoes: CartaoDaNota[] } | null>(null)

  const atende = lista.data?.atende ?? false
  const chamados = useMemo(() => lista.data?.chamados ?? [], [lista.data])
  const conversas = useMemo(() => chamados.filter((c) => !c.interno), [chamados])
  const verNaUrl = params.get('ver')
  const aba: Aba = atende && (verNaUrl === 'quadro' || verNaUrl === 'notas') ? verNaUrl : 'conversas'

  const todasAsNotas = useNotasTodas(atende)
  const notas = useMemo(() => todasAsNotas.data?.notas ?? [], [todasAsNotas.data])
  const notaPorId = useMemo(() => new Map(notas.map((n) => [n.id, n])), [notas])

  // `replace`: trocar de conversa não empilha histórico. O "voltar" do
  // navegador sai da tela, em vez de refazer chamado por chamado.
  const mudarUrl = useCallback((mudar: (p: URLSearchParams) => void) => {
    setParams((p) => {
      const novo = new URLSearchParams(p)
      mudar(novo)
      return novo
    }, { replace: true })
  }, [setParams])

  const abrirConversa = useCallback((id: number) => {
    mudarUrl((p) => { p.set('chamado', String(id)); p.delete('novo') })
  }, [mudarUrl])
  const fecharConversa = useCallback(() => mudarUrl((p) => p.delete('chamado')), [mudarUrl])
  const abrirNovo = useCallback(() => {
    setErroNovo('')
    mudarUrl((p) => p.set('novo', '1'))
  }, [mudarUrl])
  const fecharNovo = useCallback(() => mudarUrl((p) => p.delete('novo')), [mudarUrl])

  // Estas empilham histórico: o "voltar" do navegador fecha o cartão aberto e
  // devolve a aba anterior.
  const trocarAba = useCallback((para: string) => {
    setParams(para === 'conversas' ? {} : { ver: para })
  }, [setParams])
  const abrirNoQuadro = useCallback((id: number) => {
    setParams({ ver: 'quadro', chamado: String(id) })
  }, [setParams])
  const gerarNota = useCallback((cartoes: CartaoDaNota[]) => setEditando({ nota: null, cartoes }), [])
  const novaNota = useCallback(() => gerarNota([]), [gerarNota])
  const abrirNota = (nota: NotaAtualizacao) => setEditando({ nota, cartoes: nota.chamados })

  function aoMover(c: Chamado, etapa: EtapaChamado) {
    mover.mutate({ id: c.id, etapa }, {
      onError: () => setAviso('Não foi possível mover. Tente de novo.'),
    })
  }

  usePageHeader(useMemo(() => ({
    title: 'Chamados',
    subtitle: atende ? 'Dúvidas enviadas ao suporte' : 'Tire suas dúvidas com o suporte',
    actions: (
      <button type="button" className="btn btn-primary btn-sm" onClick={aba === 'notas' ? novaNota : abrirNovo}>
        <IconMais />
        {aba === 'notas' ? 'Nova nota' : aba === 'quadro' ? 'Nova tarefa' : 'Novo chamado'}
      </button>
    ),
  }), [atende, abrirNovo, novaNota, aba]))

  function aoAbrir(assunto: string, mensagem: string, anexos: number[]) {
    setErroNovo('')
    abrir.mutate({ assunto, mensagem, anexos }, {
      onSuccess: ({ chamado }) => {
        setFiltro('abertos')
        abrirConversa(chamado.id)
      },
      onError: () => setErroNovo('Não foi possível abrir o chamado. Tente de novo.'),
    })
  }

  async function aoEnviar(texto: string, anexos: number[]): Promise<boolean> {
    if (abertoId == null) return false
    try {
      await responder.mutateAsync({ id: abertoId, texto, anexos })
      return true
    } catch {
      setAviso('Não foi possível enviar. Tente de novo.')
      return false
    }
  }

  function aoEncerrar() {
    if (abertoId == null) return
    encerrar.mutate(abertoId, {
      onSuccess: () => setAviso('Chamado encerrado'),
      onError: () => setAviso('Não foi possível encerrar. Tente de novo.'),
    })
  }

  function aoCancelar() {
    if (!cancelando) return
    const { id, interno } = cancelando
    cancelar.mutate(id, {
      onSuccess: () => {
        setCancelando(null)
        setAviso(interno ? 'Tarefa excluída' : 'Chamado cancelado')
        // Excluída, não há o que ler na gaveta.
        if (interno && abertoId === id) fecharConversa()
      },
      onError: () => {
        setCancelando(null)
        setAviso(`Não foi possível ${interno ? 'excluir' : 'cancelar'}. Tente de novo.`)
      },
    })
  }

  function aoReabrir() {
    if (abertoId == null) return
    reabrir.mutate(abertoId, {
      onSuccess: () => { setFiltro('abertos'); setAviso('Chamado reaberto') },
      onError: () => setAviso('Não foi possível reabrir. Tente de novo.'),
    })
  }

  // A conversa aberta, a mesma nas duas abas. `key`: trocar de chamado a remonta, e o
  // rascunho de um não vai parar no campo do outro.
  const aberto = conversa.data && (chamados.find((c) => c.id === abertoId) ?? conversa.data.chamado)
  const conversaAberta = (naGaveta: boolean) => (abertoId != null && conversa.data && aberto ? (
    <Conversa key={conversa.data.chamado.id} conversa={conversa.data} atende={atende} naGaveta={naGaveta}
      enviando={responder.isPending}
      mudandoSituacao={encerrar.isPending || cancelar.isPending || reabrir.isPending}
      onEnviar={aoEnviar} onEncerrar={aoEncerrar}
      onCancelar={() => setCancelando(aberto)} onReabrir={aoReabrir}
      onVoltar={fecharConversa}
      menu={(
        <MenuAcoes rotulo="Ações da tarefa" itens={[
          { rotulo: 'Editar tarefa', onClick: () => setEditandoTarefa(aberto) },
          { rotulo: 'Excluir tarefa', perigo: true, onClick: () => setCancelando(aberto) },
        ]} />
      )}
      trabalho={atende && conversa.data.chamado.status !== 'cancelado' && (
        <TrabalhoDoChamado chamado={aberto} nota={aberto.nota_id ? notaPorId.get(aberto.nota_id) : undefined}
          onMover={aoMover} onVerNota={abrirNota} />
      )} />
  ) : null)

  const abaConversas = (
    <div className={`chm${abertoId != null ? ' com-conversa' : ''}${atende ? ' com-abas' : ''}`}>
      <ListaChamados chamados={conversas} atende={atende} filtro={filtro} onFiltro={setFiltro}
        abertoId={abertoId} onAbrir={abrirConversa} carregando={lista.isLoading} />

      {conversaAberta(false) ?? (
        <div className="chm-sem-conversa">
          {abertoId != null && conversa.isLoading && <span>Carregando…</span>}
          {abertoId != null && conversa.isError && (
            <>
              <span>Não foi possível abrir este chamado.</span>
              <button type="button" className="btn btn-outline btn-sm" onClick={fecharConversa}>
                Voltar à lista
              </button>
            </>
          )}
          {abertoId == null && (
            <>
              <span className="chm-sem-conversa-icone"><IconBalao /></span>
              <span>{conversas.length > 0 ? 'Selecione um chamado' : 'Nenhum chamado ainda'}</span>
              {conversas.length === 0 && !lista.isLoading && (
                <button type="button" className="btn btn-primary btn-sm" onClick={abrirNovo}>
                  <IconMais />
                  Novo chamado
                </button>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )

  return (
    <>
      {atende && (
        <div className="chm-abas">
          <Tabs active={aba} onChange={trocarAba} tabs={[
            { key: 'conversas', label: 'Conversas', count: conversas.filter((c) => c.nao_lido).length || undefined },
            { key: 'quadro', label: 'Quadro' },
            { key: 'notas', label: 'Notas de atualização' },
          ]} />
        </div>
      )}
      {aba === 'conversas' && abaConversas}
      {aba === 'quadro' && (
        <Quadro chamados={chamados} notas={notaPorId} carregando={lista.isLoading}
          enderecoDe={enderecoNoQuadro} onAbrir={abrirNoQuadro} onMover={aoMover} onVerNota={abrirNota}
          onGerarNota={gerarNota} onEditar={setEditandoTarefa} onExcluir={setCancelando} />
      )}
      {aba === 'quadro' && abertoId != null && (
        <GavetaChamado rotulo={aberto?.interno ? 'Tarefa' : 'Chamado'} onFechar={fecharConversa}
          travada={editando != null || editandoTarefa != null || cancelando != null}>
          {conversaAberta(true) ?? (
            <div className="chm-sem-conversa">
              <span>{conversa.isError ? 'Não foi possível abrir. Tente de novo.' : 'Carregando…'}</span>
              {conversa.isError && (
                <button type="button" className="btn btn-outline btn-sm" onClick={fecharConversa}>Fechar</button>
              )}
            </div>
          )}
        </GavetaChamado>
      )}
      {aba === 'notas' && (
        <ListaNotas notas={notas} carregando={todasAsNotas.isLoading} falhou={todasAsNotas.isError}
          enderecoDe={enderecoDaOrigem} onNova={novaNota} onAviso={setAviso}
          onEditar={abrirNota} />
      )}

      {editando && (
        <NotaEditor nota={editando.nota} cartoes={editando.cartoes}
          onClose={() => setEditando(null)}
          onSalva={(publicou) => {
            setAviso(publicou ? 'Nota publicada para todos'
              : editando.nota?.situacao === 'publicada' ? 'Nota corrigida' : 'Rascunho salvo')
            setEditando(null)
          }} />
      )}

      {(editandoTarefa || (criando && aba === 'quadro')) && (
        <TarefaModal tarefa={editandoTarefa}
          onClose={() => { if (editandoTarefa) setEditandoTarefa(null); else fecharNovo() }}
          onSalva={() => {
            setAviso(editandoTarefa ? 'Tarefa salva' : 'Tarefa criada')
            if (editandoTarefa) setEditandoTarefa(null)
            else fecharNovo()
          }} />
      )}
      {criando && aba === 'conversas' && (
        <NovoChamadoModal salvando={abrir.isPending} erro={erroNovo}
          onClose={fecharNovo} onAbrir={aoAbrir} />
      )}
      {/* Cancelar pede confirmação: "Cancelar" é também o nome do botão que
          desiste de uma ação, e um clique por engano tiraria o chamado da fila
          do suporte. Os rótulos dizem o que cada botão faz com o CHAMADO. */}
      {cancelando && (
        <ConfirmarModal titulo={cancelando.interno ? 'Excluir tarefa' : 'Cancelar chamado'}
          confirmar={cancelando.interno ? 'Excluir tarefa' : 'Cancelar chamado'}
          cancelar="Voltar" perigo sobreposta ocupado={cancelar.isPending}
          onConfirmar={aoCancelar} onCancelar={() => setCancelando(null)}>
          {cancelando.interno
            ? <p>A tarefa <strong>{cancelando.assunto}</strong> sai do quadro.</p>
            : <p>O suporte deixa de atender este chamado.</p>}
        </ConfirmarModal>
      )}
      {aviso && <Toast message={aviso} onDone={() => setAviso('')} />}
    </>
  )
}

/** Na conversa aberta, para quem atende: a etapa no quadro e a nota em que está. */
function TrabalhoDoChamado({ chamado, nota, onMover, onVerNota }: {
  chamado: Chamado
  nota: NotaAtualizacao | undefined
  onMover: (c: Chamado, etapa: EtapaChamado) => void
  onVerNota: (nota: NotaAtualizacao) => void
}) {
  return (
    <>
      <Dropdown rotulo="Etapa no quadro" valor={etapaDe(chamado)} onMudar={(etapa) => onMover(chamado, etapa)}
        opcoes={ETAPAS.map((e) => ({ valor: e.id, texto: e.nome }))} />
      {nota && (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => onVerNota(nota)}>
          Ver nota de atualização
        </button>
      )}
    </>
  )
}
