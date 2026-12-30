// Escrever a nota de atualização. À esquerda os cartões que ela conta; à direita o
// texto que vai sair, que começa com o deles para ser reescrito, os módulos em que a
// nota entra no Progresso (uma atividade em cada) e, embaixo, como todos vão ler.
import { useState } from 'react'
import { ApiError } from '../../api/client'
import { useConversa } from '../../hooks/useChamados'
import { useSalvarNota } from '../../hooks/useNotas'
import type { CartaoDaNota, NotaAtualizacao } from '../../services/notas.service'
import { ConfirmarModal } from '../ConfirmarModal'
import { DropdownMarcar } from '../Dropdown'
import { MODULOS } from '../progresso/dados'
import { Modal } from '../ui'
import { AnexosDaMensagem } from './Anexos'
import NotaCartao from './NotaCartao'
import { ASSUNTO_MAX, MENSAGEM_MAX, dataDaNota } from './rotulos'

const TITULO_MIN = 3

/** O campo fechado: o módulo inteiro quando é um só; com vários, os números. */
function textoDosModulos(ids: string[]): string {
  const marcados = MODULOS.filter((m) => ids.includes(m.id))
  if (marcados.length === 0) return 'Escolha os módulos'
  if (marcados.length === 1) return `${marcados[0].codigo}: ${marcados[0].nome}`
  const numeros = marcados.map((m) => m.codigo.replace(/^Módulo\s*/, ''))
  return `Módulos ${numeros.slice(0, -1).join(', ')} e ${numeros[numeros.length - 1]}`
}

/** Na ordem do Progresso, para comparar e gravar sempre do mesmo jeito. */
const naOrdem = (ids: string[]) => MODULOS.map((m) => m.id).filter((id) => ids.includes(id))

interface Props {
  /** A nota a corrigir; null = nota nova. */
  nota: NotaAtualizacao | null
  /** O que a nota conta: os dela ou, na nova, tudo o que foi liberado. */
  cartoes: CartaoDaNota[]
  onClose: () => void
  onSalva: (publicou: boolean) => void
}

/** O ponto de partida quando a nota conta mais de um cartão. */
const tituloDeVarios = () => {
  const hoje = new Date()
  const dois = (n: number) => String(n).padStart(2, '0')
  return `Atualização de ${dois(hoje.getDate())}/${dois(hoje.getMonth() + 1)}`
}

export default function NotaEditor({ nota, cartoes, onClose, onSalva }: Props) {
  const publicada = nota?.situacao === 'publicada'
  // null = ninguém escreveu ainda: o campo mostra o texto dos cartões.
  const [tituloEscrito, setTitulo] = useState<string | null>(nota?.titulo ?? null)
  const [textoEscrito, setTexto] = useState<string | null>(nota?.texto ?? null)
  const gravados = naOrdem(nota?.modulo_ids ?? [])
  const [modulos, setModulos] = useState<string[]>(gravados)
  const [semModulo, setSemModulo] = useState(false)
  const [descartando, setDescartando] = useState(false)
  const salvar = useSalvarNota()

  const unico = cartoes.length === 1 ? cartoes[0] : null
  const conversa = useConversa(unico?.id ?? null)
  const original = conversa.data?.mensagens[0]
  // Nota nova de um cartão só parte do texto dele, que ainda está chegando.
  const esperando = unico != null && textoEscrito == null && conversa.isLoading

  const titulo = tituloEscrito
    ?? (cartoes.length > 1 ? tituloDeVarios() : unico?.assunto ?? '')
  const texto = textoEscrito
    ?? (cartoes.length > 1 ? cartoes.map((c) => `• ${c.assunto}`).join('\n') : original?.texto ?? '')

  const mudou = (tituloEscrito != null && tituloEscrito !== nota?.titulo)
    || (textoEscrito != null && textoEscrito !== nota?.texto)
    || modulos.join() !== gravados.join()
  const pronto = !esperando && titulo.trim().length >= TITULO_MIN && texto.trim() !== ''

  function gravar(publicar: boolean) {
    if ((publicar || publicada) && modulos.length === 0) { setSemModulo(true); return }
    salvar.mutate({
      id: nota?.id ?? null, titulo: titulo.trim(), texto: texto.trim(), publicar,
      modulo_ids: modulos, chamado_ids: cartoes.map((c) => c.id),
    }, { onSuccess: () => onSalva(publicar) })
  }

  const fechar = () => { if (mudou) setDescartando(true); else onClose() }

  return (
    <>
      <Modal title="Nota de atualização" onClose={salvar.isPending ? () => {} : fechar}
        largura={cartoes.length > 0 ? 900 : 560} sobreposta
        footer={(
          <>
            <button type="button" className="btn btn-outline" onClick={fechar} disabled={salvar.isPending}>
              Cancelar
            </button>
            {publicada ? (
              <button type="button" className="btn btn-primary" disabled={salvar.isPending || !pronto || !mudou}
                onClick={() => gravar(false)}>
                {salvar.isPending ? 'Salvando…' : 'Salvar'}
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-outline" disabled={salvar.isPending || !pronto}
                  onClick={() => gravar(false)}>
                  Salvar rascunho
                </button>
                <button type="button" className="btn btn-primary" disabled={salvar.isPending || !pronto}
                  onClick={() => gravar(true)}>
                  {salvar.isPending ? 'Salvando…' : 'Publicar'}
                </button>
              </>
            )}
          </>
        )}>
        <div className={`nota-ed${cartoes.length > 0 ? ' com-cartoes' : ''}`}>
          {cartoes.length > 0 && (
            <aside className="nota-ed-origem">
              <div>
                <span className="nota-ed-rot">O que foi liberado</span>
                <ul className="nota-ed-cartoes">
                  {cartoes.map((c) => (
                    <li key={c.id}>
                      <strong>{c.assunto}</strong>
                      <span className="nota-ed-quem">
                        {c.interno ? 'Tarefa' : c.autor_nome ?? 'Sem nome'} · {dataDaNota(c.criado_em)}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              {unico && (original?.texto || !!original?.anexos?.length) && (
                <div className="nota-ed-original">
                  <span className="nota-ed-rot">{unico.interno ? 'O que a tarefa pedia' : 'O que o chamado pedia'}</span>
                  {original.texto && <p>{original.texto}</p>}
                  {!!original.anexos?.length && <AnexosDaMensagem anexos={original.anexos} />}
                </div>
              )}
            </aside>
          )}
          <div className="nota-ed-campos">
            <div>
              <label className="nota-ed-rot" htmlFor="nota-titulo">Título</label>
              <input id="nota-titulo" className="bm-input" type="text" value={titulo} autoFocus
                maxLength={ASSUNTO_MAX} disabled={salvar.isPending} onChange={(e) => setTitulo(e.target.value)} />
            </div>
            <div className={semModulo ? 'campo-falta' : undefined}>
              <span className="nota-ed-rot">Módulos no Progresso</span>
              <DropdownMarcar rotulo="Módulos no Progresso" texto={textoDosModulos(modulos)}
                itens={MODULOS.map((m) => ({
                  texto: `${m.codigo}: ${m.nome}`,
                  marcado: modulos.includes(m.id),
                  onMudar: (marcado: boolean) => {
                    setModulos((atual) => naOrdem(marcado ? [...atual, m.id] : atual.filter((id) => id !== m.id)))
                    setSemModulo(false)
                  },
                }))} />
              {semModulo && <p className="chm-erro" role="alert">Escolha ao menos um módulo para publicar.</p>}
            </div>
            <div>
              <label className="nota-ed-rot" htmlFor="nota-texto">O que mudou</label>
              <textarea id="nota-texto" className="bm-input chm-campo" rows={6} value={texto}
                placeholder={esperando ? 'Carregando…' : undefined}
                maxLength={MENSAGEM_MAX} disabled={salvar.isPending} onChange={(e) => setTexto(e.target.value)} />
            </div>
            <div>
              <span className="nota-ed-rot">Como todos vão ler</span>
              <NotaCartao titulo={titulo.trim() || 'Título'} texto={texto.trim() || 'O que mudou'}
                publicadaEm={nota?.publicada_em} />
            </div>
            <p className="nota-ed-aviso">Todos os usuários leem esta nota. Não cite pacientes.</p>
            {salvar.isError && (
              <p className="chm-erro" role="alert">
                {salvar.error instanceof ApiError ? salvar.error.message : 'Não foi possível salvar. Tente de novo.'}
              </p>
            )}
          </div>
        </div>
      </Modal>
      {descartando && (
        <ConfirmarModal titulo="Descartar o texto" confirmar="Descartar" cancelar="Continuar escrevendo"
          perigo sobreposta onConfirmar={onClose} onCancelar={() => setDescartando(false)}>
          <p>O que você mudou não foi salvo.</p>
        </ConfirmarModal>
      )}
    </>
  )
}
