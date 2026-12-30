// Hospitais com pendência que NINGUÉM do grupo cobre (vínculo explícito), com
// atribuição rápida a uma pessoa. Só renderiza quando há algum.
//
// `contas` (29/12/2026, chamado #43): os que têm conta de alto fluxo e nenhum
// Técnico 2 (Contas). Cada lista só oferece quem trabalha aquela demanda.
import { useState } from 'react'
import type { VolumetriaGrupo } from '../../types/api'
import { useVincularVolumetria } from '../../hooks/useVolumetria'
import { OpAvatar } from '../ui'
import { eDeContas, rotuloGrupo } from './volumetria.model'

export default function HospitaisSemCobertura({ grupo, onErro, contas = false }: {
  grupo: VolumetriaGrupo
  onErro: (msg: string) => void
  contas?: boolean
}) {
  const vincular = useVincularVolumetria()
  // Qual linha está gravando: desabilita só ela, não a lista toda.
  const [gravando, setGravando] = useState<string | null>(null)
  const singular = contas ? 'Técnico 2 (Contas)' : rotuloGrupo(grupo.papel).singular
  const lista = contas ? grupo.contas_sem_cobertura ?? [] : grupo.sem_cobertura
  const pessoas = grupo.pessoas.filter((p) => eDeContas(p) === contas)
  const unidade = contas ? ['conta', 'contas'] : ['caso', 'casos']
  if (lista.length === 0) return null

  function atribuir(hospitalKey: string, userId: string) {
    if (!userId) return
    setGravando(hospitalKey)
    vincular.mutate({ hospitalKey, userId }, {
      onError: () => onErro('Não foi possível atribuir o hospital. Tente de novo.'),
      onSettled: () => setGravando(null),
    })
  }

  return (
    <div className="card" id={contas && grupo.sem_cobertura.length > 0 ? undefined : 'vol-sem-cobertura'} style={{ marginTop: 16 }}>
      <div className="card-header">
        <div>
          <div className="card-title" style={{ color: 'var(--danger)' }}>
            {contas ? 'Contas de alto fluxo sem cobertura' : 'Hospitais sem cobertura'} ({lista.length})
          </div>
          <p className="card-sub">
            Têm {contas ? 'conta de alto fluxo' : 'pendência'} e nenhum {singular} vinculado. Atribua a alguém para entrar na carga.
          </p>
        </div>
      </div>
      <div className="card-body">
        {lista.map((h) => (
          <div className="vol-sc" key={h.hospital_key}>
            {h.operadora_key ? <OpAvatar opKey={h.operadora_key} size={28} /> : <span />}
            <span style={{ minWidth: 0 }}>
              <div className="vol-hosp-nome" title={h.hospital_nome}>{h.hospital_nome}</div>
              <div className="vol-hosp-sub">
                {grupo.role_operacional === 'administrativo'
                  ? (h.dias_sem_censo != null ? `sem censo há ${h.dias_sem_censo} ${h.dias_sem_censo === 1 ? 'dia' : 'dias'}` : 'sem censo')
                  : `${h.pendencias} ${unidade[h.pendencias === 1 ? 0 : 1]}`}
              </div>
            </span>
            <select
              className="bm-input bm-select"
              style={{ fontSize: 'var(--t-sm)' }}
              value=""
              disabled={gravando === h.hospital_key || pessoas.length === 0}
              onChange={(e) => atribuir(h.hospital_key, e.target.value)}
              aria-label={`Atribuir ${h.hospital_nome} a um ${singular}`}
            >
              <option value="">
                {gravando === h.hospital_key ? 'Atribuindo…' : 'Atribuir a…'}
              </option>
              {pessoas.map((p) => (
                <option key={p.user_id} value={p.user_id}>
                  {p.nome}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </div>
  )
}
