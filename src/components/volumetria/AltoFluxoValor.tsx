// Controle de Alto Fluxo (29/12/2026, chamado #43): o valor que faz uma conta
// virar demanda do Técnico 2 (Contas). A gestão define aqui; a conta acima dele
// aparece em Tarefas para quem cobre o hospital. Fica fora dos Parâmetros de
// carga, que são calibração recolhida: sem este valor o time não recebe nada.
import { useEffect, useState } from 'react'
import type { VolumetriaGrupo } from '../../types/api'
import { useSalvarParametrosVolumetria } from '../../hooks/useVolumetria'

const noCampo = (v: number | null | undefined) =>
  v ? v.toLocaleString('pt-BR', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }) : ''

/** "150.000,50" → 150000.5; vazio → 0 (desliga); o que não é número → null. */
function lerReais(texto: string): number | null {
  const t = texto.replace(/R\$|\s/g, '')
  if (!t) return 0
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(t)) return null
  return Number(t.replace(/\./g, '').replace(',', '.'))
}

export default function AltoFluxoValor({ grupo, podeEditar, onAviso }: {
  grupo: VolumetriaGrupo
  podeEditar: boolean
  onAviso: (msg: string) => void
}) {
  const atual = grupo.parametros.alto_fluxo_valor ?? 0
  const [texto, setTexto] = useState(() => noCampo(atual))
  const salvar = useSalvarParametrosVolumetria()
  useEffect(() => setTexto(noCampo(atual)), [atual])
  const valor = lerReais(texto)

  function aoSalvar() {
    if (valor == null) { onAviso('Confira o valor.'); return }
    salvar.mutate({ grupo: grupo.role_operacional, corpo: { alto_fluxo_valor: valor } }, {
      onSuccess: () => onAviso(valor ? 'Valor salvo. As contas foram redistribuídas.' : 'Controle de Alto Fluxo desligado.'),
      onError: (e) => onAviso(e instanceof Error && e.message ? e.message : 'Não foi possível salvar o valor.'),
    })
  }

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="card-header">
        <div>
          <div className="card-title">Controle de Alto Fluxo</div>
          <p className="card-sub">Conta acima deste valor vira demanda do Técnico 2 (Contas) do hospital.</p>
        </div>
        <form className="vol-af" onSubmit={(e) => { e.preventDefault(); aoSalvar() }}>
          <label htmlFor="vol-af-valor">Acima de R$</label>
          <input id="vol-af-valor" className="bm-input" inputMode="decimal" placeholder="Definir valor" value={texto}
            disabled={!podeEditar || salvar.isPending} aria-invalid={valor == null}
            onChange={(e) => setTexto(e.target.value)} />
          {podeEditar && valor !== atual && (
            <button type="submit" className="btn btn-primary btn-sm" disabled={salvar.isPending}>
              {salvar.isPending ? 'Salvando…' : 'Salvar'}
            </button>
          )}
        </form>
      </div>
    </div>
  )
}
