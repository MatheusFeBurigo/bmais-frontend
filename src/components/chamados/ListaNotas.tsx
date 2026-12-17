// As notas de atualização de quem escreve: os rascunhos e o que já foi publicado,
// cada uma com os cartões que conta.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApagarNota, useTirarNotaDoAr } from '../../hooks/useNotas'
import type { NotaAtualizacao } from '../../services/notas.service'
import { ConfirmarModal } from '../ConfirmarModal'
import MenuAcoes from '../MenuAcoes'
import { Badge } from '../ui'
import { dataDaNota } from './rotulos'

interface Props {
  notas: NotaAtualizacao[]
  carregando: boolean
  falhou: boolean
  enderecoDe: (chamado: { id: number; interno?: boolean }) => string
  onEditar: (nota: NotaAtualizacao) => void
  onNova: () => void
  onAviso: (texto: string) => void
}

export default function ListaNotas({ notas, carregando, falhou, enderecoDe, onEditar, onNova, onAviso }: Props) {
  const tirar = useTirarNotaDoAr()
  const apagar = useApagarNota()
  const [apagando, setApagando] = useState<NotaAtualizacao | null>(null)

  if (notas.length === 0) {
    return (
      <div className="chm-sem-conversa chn-vazio">
        {carregando && <span>Carregando…</span>}
        {falhou && <span>Não foi possível abrir as notas. Tente de novo.</span>}
        {!carregando && !falhou && (
          <>
            <span>Nenhuma nota de atualização ainda</span>
            <button type="button" className="btn btn-primary btn-sm" onClick={onNova}>Nova nota</button>
          </>
        )}
      </div>
    )
  }

  const publicadas = notas.filter((n) => n.situacao === 'publicada')
    .sort((a, b) => (b.publicada_em ?? '').localeCompare(a.publicada_em ?? ''))
  const grupos = [
    { titulo: 'Rascunhos', itens: notas.filter((n) => n.situacao === 'rascunho') },
    { titulo: 'Publicadas', itens: publicadas },
  ].filter((g) => g.itens.length > 0)

  return (
    <div className="chn">
      {grupos.map((g) => (
        <section key={g.titulo} aria-label={g.titulo}>
          <h3 className="chn-grupo">{g.titulo} <span>{g.itens.length}</span></h3>
          <ul>
            {g.itens.map((n) => (
              <li key={n.id} className="chn-nota">
                <div className="chn-corpo">
                  <button type="button" className="chn-titulo" onClick={() => onEditar(n)}>{n.titulo}</button>
                  <p>{n.texto}</p>
                  <div className="chn-pe">
                    {n.situacao === 'publicada'
                      ? <><Badge variant="success" dot>Publicada</Badge><span>{dataDaNota(n.publicada_em)}</span></>
                      : <><Badge variant="caution" dot>Rascunho</Badge><span>{dataDaNota(n.atualizada_em)}</span></>}
                    {n.chamados.map((c) => (
                      <span key={c.id}>
                        {c.interno
                          ? 'Tarefa: '
                          : `Chamado de ${c.autor_nome ?? 'Sem nome'}, aberto em ${dataDaNota(c.criado_em)}: `}
                        <Link to={enderecoDe(c)}>{c.assunto}</Link>
                      </span>
                    ))}
                  </div>
                </div>
                <MenuAcoes rotulo={`Ações da nota ${n.titulo}`} itens={[
                  { rotulo: n.situacao === 'publicada' ? 'Corrigir' : 'Editar e publicar', onClick: () => onEditar(n) },
                  n.situacao === 'publicada'
                    ? {
                      rotulo: 'Tirar do ar', desabilitado: tirar.isPending,
                      onClick: () => tirar.mutate(n.id, {
                        onSuccess: () => onAviso('Nota fora do ar'),
                        onError: () => onAviso('Não foi possível tirar do ar. Tente de novo.'),
                      }),
                    }
                    : { rotulo: 'Apagar', perigo: true, onClick: () => setApagando(n) },
                ]} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {apagando && (
        <ConfirmarModal titulo="Apagar rascunho" confirmar="Apagar" cancelar="Voltar" perigo
          ocupado={apagar.isPending} onCancelar={() => setApagando(null)}
          onConfirmar={() => apagar.mutate(apagando.id, {
            onSuccess: () => { setApagando(null); onAviso('Rascunho apagado') },
            onError: () => { setApagando(null); onAviso('Não foi possível apagar. Tente de novo.') },
          })}>
          <p>O rascunho <strong>{apagando.titulo}</strong> será apagado.</p>
        </ConfirmarModal>
      )}
    </div>
  )
}
