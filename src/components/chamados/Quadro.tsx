// Quadro de quem atende: os chamados de todos e as tarefas dele, por etapa do
// trabalho. Quem abriu o chamado lê a etapa na própria conversa; o quadro, e mover
// os cartões, é só de quem atende.
//
// O cartão anda de três jeitos: arrastando, pelo menu "⋮" (teclado e toque, em que
// arrastar não funciona) e pela conversa aberta. Componente puro: recebe os
// chamados e avisa o que foi pedido. O botão da coluna Liberado escreve uma nota de
// atualização só, com tudo o que foi liberado e ainda não está em nota: ninguém
// escreve cartão por cartão (17/12/2026, pedido do usuário).
import { useState } from 'react'
import { Link } from 'react-router-dom'
import MenuAcoes from '../MenuAcoes'
import type { Chamado, EtapaChamado } from '../../services/chamados.service'
import type { NotaAtualizacao } from '../../services/notas.service'
import { IconClipe } from './Anexos'
import { ETAPAS, etapaDe, iniciais, noQuadro, quando } from './rotulos'

interface Props {
  chamados: Chamado[]
  notas: ReadonlyMap<number, NotaAtualizacao>
  carregando: boolean
  enderecoDe: (id: number) => string
  onAbrir: (id: number) => void
  onMover: (chamado: Chamado, etapa: EtapaChamado) => void
  /** Abrir a nota em que o cartão está. */
  onVerNota: (nota: NotaAtualizacao) => void
  onGerarNota: (cartoes: Chamado[]) => void
  onEditar: (tarefa: Chamado) => void
  onExcluir: (tarefa: Chamado) => void
}

const IconTarefa = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="4" /><path d="m8 12 3 3 5-6" /></svg>
)

const ultimo = (c: Chamado) => new Date(c.etapa_em ?? c.criado_em).getTime()

export default function Quadro({
  chamados, notas, carregando, enderecoDe, onAbrir, onMover, onVerNota, onGerarNota, onEditar, onExcluir,
}: Props) {
  const [arrastando, setArrastando] = useState<Chamado | null>(null)
  const [sobre, setSobre] = useState<EtapaChamado | null>(null)
  const noBoard = chamados.filter(noQuadro)
  const semNota = noBoard.filter((c) => etapaDe(c) === 'liberado' && !c.nota_id)

  return (
    <div className="chq">
      {ETAPAS.map((etapa) => {
        // O último que chegou à coluna fica em cima: é o que acabou de andar.
        const daEtapa = noBoard.filter((c) => etapaDe(c) === etapa.id)
          .sort((a, b) => ultimo(b) - ultimo(a))
        const recebe = arrastando !== null && etapaDe(arrastando) !== etapa.id
        return (
          <section key={etapa.id} aria-label={etapa.nome}
            className={`chq-coluna${recebe && sobre === etapa.id ? ' sobre' : ''}`}
            onDragOver={(e) => {
              if (!recebe) return
              e.preventDefault()
              e.dataTransfer.dropEffect = 'move'
              setSobre(etapa.id)
            }}
            onDragLeave={(e) => {
              // Passar por cima de um cartão da coluna também dispara a saída dela.
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSobre(null)
            }}
            onDrop={(e) => {
              e.preventDefault()
              setSobre(null)
              setArrastando(null)
              if (arrastando && recebe) onMover(arrastando, etapa.id)
            }}>
            <header className="chq-cab">
              <span className={`chq-ponto ${etapa.id}`} aria-hidden="true" />
              <h3>{etapa.nome}</h3>
              <span className="chq-n">{daEtapa.length}</span>
            </header>
            {etapa.id === 'liberado' && (
              <button type="button" className="btn btn-primary btn-sm chq-gerar" disabled={carregando}
                onClick={() => onGerarNota(semNota)}>
                Gerar nota de atualização
                {semNota.length > 0 && <span>{semNota.length}</span>}
              </button>
            )}
            <div className="chq-lista">
              {daEtapa.length === 0 && (
                <p className="chq-vazia">{carregando ? 'Carregando…' : etapa.vazia}</p>
              )}
              {daEtapa.map((c) => (
                <Cartao key={c.id} chamado={c} nota={c.nota_id ? notas.get(c.nota_id) : undefined}
                  arrastado={arrastando?.id === c.id} endereco={enderecoDe(c.id)}
                  onAbrir={() => onAbrir(c.id)} onMover={(para) => onMover(c, para)}
                  onVerNota={onVerNota} onEditar={() => onEditar(c)} onExcluir={() => onExcluir(c)}
                  onPegar={() => setArrastando(c)}
                  onSoltar={() => { setArrastando(null); setSobre(null) }} />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}

function Cartao({
  chamado: c, nota, arrastado, endereco, onAbrir, onMover, onVerNota, onEditar, onExcluir, onPegar, onSoltar,
}: {
  chamado: Chamado
  nota: NotaAtualizacao | undefined
  arrastado: boolean
  endereco: string
  onAbrir: () => void
  onMover: (etapa: EtapaChamado) => void
  onVerNota: (nota: NotaAtualizacao) => void
  onEditar: () => void
  onExcluir: () => void
  onPegar: () => void
  onSoltar: () => void
}) {
  const etapa = etapaDe(c)
  return (
    <article className={`chq-cartao${arrastado ? ' arrastado' : ''}`} draggable
      onClick={onAbrir}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move'
        // O Firefox só arrasta o que leva algum dado.
        e.dataTransfer.setData('text/plain', c.assunto)
        onPegar()
      }}
      onDragEnd={onSoltar}>
      <div className="chq-cartao-topo">
        {/* O cartão inteiro abre a conversa; o link é o caminho do teclado. */}
        <Link to={endereco} draggable={false} onClick={(e) => e.stopPropagation()}>{c.assunto}</Link>
        <MenuAcoes rotulo={`Ações de ${c.assunto}`} itens={[
          ...ETAPAS.filter((e) => e.id !== etapa)
            .map((e) => ({ rotulo: `Mover para ${e.nome}`, onClick: () => onMover(e.id) })),
          ...(nota ? [{ rotulo: 'Ver nota de atualização', onClick: () => onVerNota(nota) }] : []),
          ...(c.interno ? [
            { rotulo: 'Editar tarefa', onClick: onEditar },
            { rotulo: 'Excluir tarefa', perigo: true, onClick: onExcluir },
          ] : []),
        ]} />
      </div>
      {c.previa && <p className="chq-previa">{c.previa}</p>}
      <div className="chq-autor">
        {c.interno
          ? <span className="chq-tarefa"><IconTarefa />Tarefa</span>
          : <span className="chm-avatar" aria-hidden="true">{iniciais(c.autor_nome, c.autor_email)}</span>}
        {/* A tarefa de outro administrador diz de quem é; a própria, não precisa. */}
        {!(c.interno && c.meu) && (
          <span className="chq-autor-nome">{c.meu ? 'Você' : (c.autor_nome ?? c.autor_email ?? 'Sem nome')}</span>
        )}
        <time dateTime={c.criado_em} title={c.interno ? 'Criada em' : 'Aberto em'}>{quando(c.criado_em)}</time>
      </div>
      {(c.nao_lido || !!c.n_anexos || nota) && (
        <div className="chq-marcas">
          {c.nao_lido && <span className="chm-item-novo">Nova mensagem</span>}
          {!!c.n_anexos && (
            <span className="chq-marca" title={c.n_anexos === 1 ? '1 arquivo' : `${c.n_anexos} arquivos`}>
              <IconClipe size={12} />{c.n_anexos}
            </span>
          )}
          {nota && (
            <span className={`chq-marca${nota.situacao === 'publicada' ? ' publicada' : ''}`}>
              {nota.situacao === 'publicada' ? 'Nota publicada' : 'Nota em rascunho'}
            </span>
          )}
        </div>
      )}
    </article>
  )
}
