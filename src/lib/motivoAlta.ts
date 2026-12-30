// Motivo da alta: a lista padrão TISS/ANS (29/12/2026, chamado). Espelho de
// `domain/motivo_alta.py` no backend: o banco guarda o CÓDIGO, a tela mostra o
// código com o nome. Os grupos são os do primeiro algarismo; a ordem é a da
// modal de alta.
export const GRUPOS_MOTIVO_ALTA = [
  { grupo: 'Alta', motivos: [
    { codigo: '11', nome: 'Alta curado' },
    { codigo: '12', nome: 'Alta melhorado' },
    { codigo: '14', nome: 'Alta a pedido' },
    { codigo: '15', nome: 'Alta com previsão de retorno para acompanhamento' },
    { codigo: '16', nome: 'Alta por evasão' },
    { codigo: '18', nome: 'Alta por outros motivos' },
    { codigo: '19', nome: 'Alta de paciente agudo em psiquiatria' },
  ] },
  { grupo: 'Transferência', motivos: [
    { codigo: '31', nome: 'Transferência para outro estabelecimento' },
    { codigo: '32', nome: 'Transferência para internação domiciliar (Home Care)' },
    { codigo: '33', nome: 'Transferência para hospital de pós-agudo' },
  ] },
  { grupo: 'Óbito', motivos: [
    { codigo: '41', nome: 'Óbito com declaração de óbito fornecida pelo médico assistente' },
    { codigo: '42', nome: 'Óbito com declaração de óbito fornecida pelo Instituto Médico Legal (IML)' },
    { codigo: '43', nome: 'Óbito com declaração de óbito fornecida pelo Serviço de Verificação de Óbito (SVO)' },
  ] },
  { grupo: 'Encerramento', motivos: [
    { codigo: '51', nome: 'Encerramento administrativo' },
  ] },
  { grupo: 'Mãe e recém-nascido', motivos: [
    { codigo: '61', nome: 'Alta da mãe/puérpera e do recém-nascido' },
    { codigo: '62', nome: 'Alta da mãe/puérpera e permanência do recém-nascido' },
    { codigo: '63', nome: 'Alta da mãe/puérpera e óbito do recém-nascido' },
    { codigo: '64', nome: 'Alta da mãe/puérpera com óbito fetal' },
    { codigo: '65', nome: 'Óbito da gestante e do concepto' },
    { codigo: '66', nome: 'Óbito da mãe/puérpera e alta do recém-nascido' },
    { codigo: '67', nome: 'Óbito da mãe/puérpera e permanência do recém-nascido' },
  ] },
] as const

export type MotivoAlta = (typeof GRUPOS_MOTIVO_ALTA)[number]['motivos'][number]['codigo']

const HOMECARE = '32'

// A lista de 08/10 a 29/12/2026, das altas já dadas: vale o código que
// corresponde. A lista padrão divide "Transferência" e "Óbito" em três cada, e
// não há como saber qual foi: ficam com o nome antigo.
const ANTIGOS: Record<string, string> = {
  alta_medica: '12', homecare: HOMECARE, a_pedido: '14', evasao: '16', administrativa: '51', outro: '18',
}
const SEM_CODIGO: Record<string, string> = { transferencia: 'Transferência', obito: 'Óbito' }

const ROTULOS = new Map<string, string>(GRUPOS_MOTIVO_ALTA.flatMap(
  (g) => g.motivos.map((m) => [m.codigo, `${m.codigo} - ${m.nome}`] as const)))

/** "12 - Alta melhorado". Alta sem motivo (a do censo, a inferida e as anteriores
 *  a 08/10/2026) não tem rótulo: quem exibe decide o que mostrar no lugar. */
export function rotuloMotivoAlta(motivo: string | null | undefined): string | null {
  if (!motivo) return null
  return ROTULOS.get(ANTIGOS[motivo] ?? motivo) ?? SEM_CODIGO[motivo] ?? null
}

/** Saiu do hospital para o home care? */
export function altaParaHomecare(motivo: string | null | undefined): boolean {
  return motivo != null && (ANTIGOS[motivo] ?? motivo) === HOMECARE
}
