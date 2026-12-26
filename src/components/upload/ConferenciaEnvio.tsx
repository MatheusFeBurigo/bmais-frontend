// Conferência do envio, ANTES de salvar (chamado #8, 22/12/2026).
//
// O botão do formulário só confere: o sistema lê os arquivos (a prévia não grava
// nada) e a tela mostra quem vai entrar e em qual operadora, com as mesmas abas e
// a mesma lista da conferência de depois de salvar. Só então aparece o Salvar,
// cuja confirmação conta os pacientes por operadora.
//
// Somente leitura: nada foi gravado, então não há lápis nem lixeira na linha.
import { useState } from 'react'
import type { PreviaCenso } from '../../services/censos.service'
import { ABA_TODOS, AbasOperadora, agruparPorOperadora } from './AbasOperadora'
import { ListaPacientes } from './ListaPacientes'
import { plural } from './comuns'
import { AvisoMesmoDia } from './AvisoMesmoDia'

function dataBr(iso?: string | null): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso ?? '')
  return m ? `${m[3]}/${m[2]}/${m[1]}` : null
}

function ArquivoConferido({ previa, operadoraEscolhida, operadoras }: {
  previa: PreviaCenso
  operadoraEscolhida: string
  operadoras: { key: string; nome: string }[]
}) {
  const [aba, setAba] = useState(ABA_TODOS)
  const pacientes = previa.pacientes ?? []
  const emLeito = pacientes.filter((p) => p.situacao !== 'ALTA')
  const comAlta = pacientes.filter((p) => p.situacao === 'ALTA')
  const grupos = agruparPorOperadora(emLeito, comAlta,
    { operadora_escolhida: operadoraEscolhida, operadoras_divergentes: [] }, operadoras)
  const variasOperadoras = grupos.length > 1
  const abaAtiva = variasOperadoras && grupos.some((g) => g.key === aba) ? aba : ABA_TODOS
  const grupo = abaAtiva === ABA_TODOS ? null : grupos.find((g) => g.key === abaAtiva) ?? null
  const data = dataBr(previa.data_censo)
  const inicio = dataBr(previa.periodo_inicio)

  return (
    <div className="up-arquivo">
      <div className="up-arquivo-topo">
        <span className="up-arquivo-nome" title={previa.arquivo}>{previa.arquivo}</span>
        {data && (
          <span className="up-data-censo">
            <span className="up-data-censo-rot">Censo de</span>{' '}
            <b>{inicio && inicio !== data ? `${inicio} a ${data}` : data}</b>
          </span>
        )}
      </div>
      {previa.erro ? (
        <div className="up-arquivo-erro"><strong>Não será salvo.</strong> {previa.erro}</div>
      ) : previa.precisa_hospital ? (
        <div className="up-arquivo-sub">Hospital não reconhecido: você escolhe depois de salvar.</div>
      ) : (
        <div className="up-painel">
          <div className="up-arquivo-sub">
            <strong>{previa.total ?? 0}</strong> {plural(previa.total ?? 0, 'paciente')}
            {(previa.total ?? 0) > 0 && (
              <> ({previa.internados ?? 0} {plural(previa.internados ?? 0, 'internado')},{' '}
                {previa.altas ?? 0} {plural(previa.altas ?? 0, 'alta')})</>
            )}
            {(previa.pendentes ?? 0) > 0 && <> · {previa.pendentes} para completar</>}
          </div>
          <AvisoMesmoDia recebidos={previa.ja_recebidos} dataCenso={previa.data_censo} />
          {variasOperadoras && (
            <AbasOperadora
              grupos={grupos}
              ativa={abaAtiva}
              onAba={setAba}
              escolhida={operadoraEscolhida}
              total={pacientes.length}
            />
          )}
          {pacientes.length > 0 && (
            <ListaPacientes
              emLeito={grupo ? grupo.emLeito : emLeito}
              comAlta={grupo ? grupo.comAlta : comAlta}
            />
          )}
        </div>
      )}
    </div>
  )
}

export function ConferenciaEnvio({ previas, operadoraEscolhida, operadoras }: {
  previas: PreviaCenso[]
  operadoraEscolhida: string
  operadoras: { key: string; nome: string }[]
}) {
  return (
    <>
      <div className="section-label">Conferência</div>
      <div className="up-resultado">
        {previas.map((p) => (
          <ArquivoConferido key={p.arquivo} previa={p}
                            operadoraEscolhida={operadoraEscolhida} operadoras={operadoras} />
        ))}
      </div>
    </>
  )
}
