// Conteúdo dos módulos de Administração (cadastros, contas, regras de prazo e
// trilha) e do anexo de Referência.
//
// Cadastros e Movimentações ficam presos às telas 'equipe' e 'logs', as regras
// de prazo à tela 'configuracoes' e o avanço da obra à tela 'progresso': são
// assuntos de manutenção do sistema, e quem não administra não os encontra no
// índice. O anexo de status é transversal,
// porque a pastilha que ele explica aparece em praticamente toda tela.
import { useState } from 'react'
import type { UserRole } from '../../types/api'
import { ROLE_LABEL, temAreaNaDistribuicao, temEscopoHospital, temEscopoOperadora } from '../../lib/usuarioRoles'
import { ACOES_NO_PAINEL } from '../../lib/recursos'
import { Callout, Chip, Key, Metric, Metrics, SoGestao, Tabela } from './blocos'
import { ComoFazer, Tela, type PassoAjuda } from './replica'
import { PAPEIS_CADASTRO } from './acessoAjuda'
import {
  ReplicaAdicionarProfissional, ReplicaConfirmarExclusao, ReplicaCriarAcesso, ReplicaMalha,
  ReplicaNovoHospital, ReplicaNovoUsuario, ReplicaProfissionais, ReplicaUsuarios,
} from './exemplosCadastros'

// O que marcar em "Nível de acesso", papel a papel. O rótulo e a descrição do
// cartão vêm da própria tela (lib/usuarioRoles); aqui fica só o "para quem é".
const PARA_QUEM: Partial<Record<UserRole, string>> = {
  tecnico: 'Para quem faz as visitas de auditoria e registra os relatórios.',
  administrativo: 'Para quem envia os censos e cobra os hospitais que atrasam.',
  coordenador_tecnico: 'Para quem distribui os hospitais entre os técnicos, na Distribuição de tarefas, e também trabalha como técnico.',
  coordenador_administrativo: 'Para quem distribui as operadoras entre os operacionais, na Distribuição de tarefas, e também trabalha como operacional.',
  analista: 'Para quem acompanha a operação sem alterar pacientes e mantém os cadastros desta tela.',
  gestor: 'Para quem gerencia a equipe: acompanha o fluxo no Painel do Gestor, divide a carga na Distribuição de tarefas e ajusta as Configurações.',
  diretor: 'Para quem acompanha os indicadores da operação no Dashboard da Diretoria e no Painel do Gestor. Não trabalha nas Tarefas.',
}

function passosDaConta(papel: UserRole): PassoAjuda[] {
  const porOperadora = temEscopoOperadora(papel)
  const escopo = temEscopoHospital(papel) || porOperadora
  const naDistribuicao = temAreaNaDistribuicao(papel)
  const passos: PassoAjuda[] = [
    { n: 1, titulo: 'Clique em Novo usuário', corpo: <>Na aba <strong>Usuários de acesso</strong> da tela Operações. Abre a página de cadastro da conta.</> },
    { n: 2, titulo: 'Preencha os Dados de acesso', corpo: <>Nome, e-mail e senha, de no mínimo 6 caracteres. A pessoa entra com esse e-mail e essa senha. O e-mail não pode ser trocado depois; a senha, sim, pelo botão <strong>Senha</strong> da lista ou pelo campo <strong>Redefinir senha</strong> do Editar. <strong>Continuar</strong> (ou Enter) fecha a etapa com um ok e abre a próxima.</> },
    {
      n: 3,
      titulo: `Em Nível de acesso, marque ${ROLE_LABEL[papel]}`,
      corpo: (
        <>
          {PARA_QUEM[papel]} Marcar já conclui a etapa.{' '}
          {porOperadora
            ? <>Este papel <strong>tem escopo por operadora</strong>: a etapa de operadoras abre em seguida.</>
            : escopo
              ? <>Este papel <strong>tem escopo por hospital</strong>: a etapa de hospitais abre em seguida.</>
              : naDistribuicao
                ? <>Este papel <strong>recebe os hospitais na Distribuição de tarefas</strong>, e não aqui: a etapa de hospitais não aparece. Enquanto não tiver nenhum, enxerga a operação inteira; com hospitais, vê só os pacientes, censos e tarefas deles.</>
                : <>Este papel <strong>não tem escopo</strong>: enxerga a operação inteira, e a etapa de hospitais ou operadoras não aparece.</>}
        </>
      ),
    },
  ]
  if (porOperadora) {
    passos.push({
      n: 4,
      titulo: 'Escolha as operadoras',
      corpo: <>A pessoa atende todos os hospitais das operadoras marcadas e verá só os pacientes e tarefas delas. Nesses hospitais ela recebe os censos de todas as operadoras, com os das marcadas primeiro. Num hospital que atende várias operadoras, ela vê só os pacientes das que foram marcadas. <strong>Sem nenhuma marcada, ela vê a operação inteira.</strong></>,
    })
  } else if (escopo) {
    passos.push({
      n: 4,
      titulo: 'Escolha os hospitais',
      corpo: <>A pessoa verá só os pacientes, censos e tarefas desses hospitais. Busque pelo nome e marque cada um; o hospital que atende várias operadoras aparece uma vez só e vale para todas. Se marcar ou limpar a lista inteira sem querer, <strong>Desfazer</strong> volta ao que estava antes. <strong>Sem nenhum marcado, ela vê a operação inteira.</strong></>,
    })
  }
  passos.push({
    n: passos.length + 1,
    titulo: 'Clique em Criar usuário',
    corpo: <>A conta já pode entrar. No primeiro acesso, a pessoa vê <strong>Crie sua senha</strong>, para trocar a senha que você definiu por uma só dela; <strong>Agora não</strong> deixa o convite para o acesso seguinte. {porOperadora ? 'O papel e as operadoras podem ser mudados' : escopo ? 'O papel e os hospitais podem ser mudados' : 'O papel pode ser mudado'} depois pelo botão <strong>Editar</strong> da lista{naDistribuicao ? '; os hospitais, na Distribuição de tarefas' : ''}.</>,
  })
  return passos
}

/** "Criar conta para a equipe interna", com a escolha do tipo de usuário: a
 *  réplica e os passos mudam conforme o papel, porque o formulário real muda
 *  (o técnico escolhe hospitais e o operacional, operadoras). */
function CadastroDeConta() {
  const [papel, setPapel] = useState<UserRole>('tecnico')
  const passos = passosDaConta(papel)
  const porOperadora = temEscopoOperadora(papel)
  const escopo = temEscopoHospital(papel) || porOperadora
  const naDistribuicao = temAreaNaDistribuicao(papel)
  return (
    <>
      <ComoFazer titulo={`Criar uma conta de ${ROLE_LABEL[papel]}`} passos={passos}>
        <div className="aj-tipos" role="group" aria-label="Tipo de usuário">
          <span className="aj-tipos-lbl">Tipo de usuário:</span>
          {PAPEIS_CADASTRO.map((r) => (
            <button key={r} type="button" aria-pressed={papel === r}
              className={`aj-tipo${papel === r ? ' ativo' : ''}`} onClick={() => setPapel(r)}>
              {ROLE_LABEL[r]}
            </button>
          ))}
        </div>
        <Tela nome="Operações" largura={900}
          descricao="Aba Usuários de acesso: as contas da equipe interna e o papel de cada uma.">
          <ReplicaUsuarios marcas={{ novo: 1 }} />
        </Tela>
        <Tela nome="Novo usuário de acesso" largura={720}
          descricao="Primeira etapa aberta: os dados com que a pessoa vai entrar.">
          <ReplicaNovoUsuario papel={papel} aberta="conta" marcas={{ credenciais: 2 }} />
        </Tela>
        <Tela nome="Novo usuário de acesso" largura={720}
          descricao={escopo
            ? `Dados de acesso concluídos. ${ROLE_LABEL[papel]} tem escopo de ${porOperadora ? 'operadoras' : 'hospitais'}.`
            : naDistribuicao
              ? `Dados de acesso concluídos. ${ROLE_LABEL[papel]} não tem etapa de escopo: os hospitais vêm da Distribuição de tarefas.`
              : `Dados de acesso concluídos. ${ROLE_LABEL[papel]} não tem escopo: enxerga a operação inteira.`}>
          <ReplicaNovoUsuario papel={papel} aberta="nivel"
            marcas={escopo ? { papel: 3 } : { papel: 3, criar: 4 }} />
        </Tela>
        {escopo && (
          <Tela nome="Novo usuário de acesso" largura={720}
            descricao={porOperadora
              ? 'Última etapa: as operadoras que a pessoa vai atender.'
              : 'Última etapa: os hospitais que a pessoa vai enxergar.'}>
            <ReplicaNovoUsuario papel={papel} aberta="escopo" marcas={{ escopo: 4, criar: 5 }} />
          </Tela>
        )}
      </ComoFazer>
    </>
  )
}

export function ModuloOperacoes() {
  return (
    <>
      <h3>Objetivo</h3>
      <p>
        Manter os <strong>cadastros que sustentam as demais telas</strong>. Nada aqui é atividade do
        dia a dia: são os registros que precisam existir antes, para que o restante da plataforma
        funcione.
      </p>
      <Tabela cabecalho={['Aba', 'O que se cadastra']} larguras={['210px']}>
        <tr><Key>Auditores</Key>
          <td>Os enfermeiros e médicos auditores, os hospitais que cada um cobre e o acesso deles ao
            portal do profissional. Os médicos ativos são os oferecidos ao registrar um
            relatório{ACOES_NO_PAINEL && ' e ao agendar uma visita'}.</td></tr>
        <tr><Key>Usuários de acesso</Key>
          <td>As contas da equipe interna e o papel de cada uma, que define o que a pessoa vê e o
            que pode fazer.</td></tr>
        <tr><Key>Hospitais e operadoras</Key>
          <td>Quais unidades existem e quais operadoras cada uma atende. É o que permite que um
            censo enviado seja reconhecido e vinculado ao hospital certo.</td></tr>
      </Tabela>

      <h3>Quem acessa</h3>
      <p>
        O perfil analista, que mantém os três cadastros. Os demais perfis não entram aqui.
      </p>

      <h3>Passo a passo</h3>
      <p>
        Há dois caminhos para criar o acesso de alguém, conforme quem é a pessoa.{' '}
        <strong>Médicos e enfermeiros</strong> são cadastrados como auditores, e a conta nasce
        junto, levando ao portal do profissional. <strong>A equipe interna</strong> (técnicos,
        operacionais, coordenadores, analistas, gestores e diretores) recebe uma conta de acesso,
        com o papel escolhido no cadastro.
      </p>

      <ComoFazer
        titulo="Cadastrar um médico auditor ou um enfermeiro"
        passos={[
          { n: 1, titulo: 'Clique em Adicionar', corpo: <>Na aba <strong>Auditores</strong> da tela Operações.</> },
          { n: 2, titulo: 'Escolha o tipo e informe o nome', corpo: <><strong>Médico(a) Auditor(a)</strong> ou <strong>Enfermeiro(a)</strong>. O tipo decide o portal que a pessoa vai usar. Ao registrar relatório, os médicos ativos aparecem em <strong>Médico auditor</strong> e os enfermeiros ativos em <strong>Enfermeiro auditor</strong>.</> },
          { n: 3, titulo: 'Informe o e-mail e a senha inicial', corpo: <>São obrigatórios: com eles o profissional entra no portal dele, que não mostra nenhuma informação interna. A senha tem no mínimo 6 caracteres. Ao entrar, ele é convidado a trocá-la por uma só dele.</> },
          { n: 4, titulo: 'Marque os hospitais que ele cobre', corpo: <>Escolha a cidade e marque os hospitais dela; vários entram de uma vez. Um hospital que atende mais de uma operadora aparece uma vez só e vale para todas; para deixar só algumas, abra a contagem de operadoras ao lado do nome do hospital, aqui mesmo, ou use o botão <strong>Operadoras</strong> da ficha depois. A escala também pode ficar para depois.</> },
          { n: 5, titulo: 'Escolha o serviço', corpo: <>Aparece quando há hospital marcado e vale para todos eles: análise de conta, auditoria concorrente, ambulatório ou pronto socorro. Serviço diferente por hospital se ajusta na ficha.</> },
          { n: 6, titulo: 'Clique em Adicionar', corpo: <>O aviso diz o que entrou. Se o e-mail já estiver em uso, o profissional é gravado sem acesso, e o acesso se cria depois pelo <strong>Editar</strong>.</> },
        ]}
      >
        <Tela nome="Operações" largura={900}
          descricao="Aba Auditores: a equipe assistencial, com o e-mail de acesso e o número de hospitais de cada um.">
          <ReplicaProfissionais marcas={{ adicionar: 1 }} />
        </Tela>
        <Tela nome="Operações" largura={600}
          descricao="Formulário de novo profissional, preenchido com um médico auditor e dois hospitais.">
          <ReplicaAdicionarProfissional marcas={{ tipo: 2, acesso: 3, hospitais: 4, servico: 5, adicionar: 6 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Dar acesso a um profissional que ainda não tem"
        passos={[
          { n: 1, titulo: 'Clique em Editar, na linha dele', corpo: <>Quem ainda não tem acesso aparece com <strong>Sem acesso</strong> na coluna de e-mail.</> },
          { n: 2, titulo: 'Informe o e-mail e a senha inicial', corpo: <>O campo de senha aparece ao digitar o e-mail. A senha tem no mínimo 6 caracteres, e no primeiro acesso o auditor é convidado a trocá-la por uma só dele. O papel (médico ou enfermeiro) sai do tipo do cadastro.</> },
          { n: 3, titulo: 'Clique em Salvar', corpo: <>O auditor já pode entrar no portal. <strong>Desativar acesso</strong>, no menu ⋮ da linha, suspende o acesso, e reativar o devolve.</> },
        ]}
      >
        <Tela nome="Operações" largura={900}
          destaques={{ 'tbody tr:nth-child(2) td:last-child .btn:nth-child(3)': 1 }}
          descricao="Paulo Mendes ainda não tem acesso à plataforma.">
          <ReplicaProfissionais />
        </Tela>
        <Tela nome="Operações" largura={560} descricao="Ficha do auditor com o e-mail de acesso preenchido.">
          <ReplicaCriarAcesso marcas={{ dados: 2, salvar: 3 }} />
        </Tela>
      </ComoFazer>

      <CadastroDeConta />

      <Callout tipo="info" titulo="Coordenador técnico ou coordenador operacional?">
        Escolha pela equipe que a pessoa vai coordenar. O <strong>coordenador técnico</strong>{' '}
        coordena quem faz as visitas e registra os relatórios: divide os hospitais entre os
        técnicos, aprova o relatório do operacional e decide os pedidos de relatório fora da área.
        O <strong>coordenador operacional</strong> coordena quem envia e cobra os censos: divide as
        operadoras entre os operacionais e pausa e retoma a prorrogação. Nos dois papéis a etapa de
        área não aparece no cadastro: os hospitais da pessoa vêm da Distribuição de tarefas. Para
        promover alguém que já tem conta, use <strong>Editar</strong> e troque o nível de acesso;
        depois, confira a área dela na Distribuição de tarefas.
      </Callout>

      <ComoFazer
        titulo="Desativar ou excluir um auditor"
        passos={[
          { n: 1, titulo: 'Clique no ⋮ da linha', corpo: <>Fica depois de <strong>Senha</strong>, <strong>Pedir troca</strong> e <strong>Editar</strong>. Na aba Usuários de acesso o menu é o mesmo, para as contas da equipe interna.</> },
          { n: 2, titulo: 'Só quer tirar o acesso? Desativar acesso', corpo: <>A pessoa deixa de entrar e sai das listas de escala, mas o cadastro e o histórico ficam. <strong>Reativar acesso</strong>, no mesmo menu, desfaz.</> },
          { n: 3, titulo: 'Quer apagar de vez? Excluir auditor', corpo: <>Sai o cadastro, a escala de hospitais e a conta de login. Relatórios e visitas já registrados com o nome dele continuam no histórico.</> },
          { n: 4, titulo: 'Confirme', corpo: <>As duas ações pedem confirmação numa janela. A exclusão não tem volta.</> },
        ]}
      >
        <Tela nome="Operações" largura={900}
          destaques={{ 'tbody tr:first-child .menu-acoes-btn': 1 }}
          descricao="Menu ⋮ aberto na linha de Ana Clara Souza.">
          <ReplicaProfissionais menuAberto={{ desativar: 2, excluir: 3 }} />
        </Tela>
        <Tela nome="Excluir auditor" largura={520} descricao="A confirmação diz o que sai e o que fica.">
          <ReplicaConfirmarExclusao marcas={{ confirmar: 4 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Cadastrar um hospital"
        passos={[
          { n: 1, titulo: 'Clique em Novo e escolha Hospital', corpo: <>Na aba <strong>Hospitais e operadoras</strong>. É o caminho para um hospital que atende mais de uma operadora. Para criar só numa delas, use o <strong>+ Hospital</strong> do cartão da operadora.</> },
          { n: 2, titulo: 'Informe o nome', corpo: <>Obrigatório.</> },
          { n: 3, titulo: 'Escolha a cidade', corpo: <>Obrigatória. A lista traz as cidades já cadastradas, e escolher uma preenche a UF. Usar a da lista evita a mesma cidade com duas grafias.</> },
          { n: 4, titulo: 'Marque as operadoras que ele atende', corpo: <>Ao menos uma. O hospital passa a aparecer dentro de cada uma delas. Pelo <strong>+ Hospital</strong> este bloco não aparece: a operadora do cartão já vem escolhida.</> },
          { n: 5, titulo: 'Complete contato e endereço, se tiver', corpo: <>CNPJ, telefone, e-mail, CEP, endereço e observações são opcionais e podem ser preenchidos depois.</> },
          { n: 6, titulo: 'Clique em Adicionar hospital', corpo: <>Se faltar algo obrigatório, o campo fica marcado com o que falta.</> },
        ]}
      >
        <Tela nome="Operações" largura={900}
          descricao="Aba Hospitais e operadoras, com o menu Novo aberto.">
          <ReplicaMalha novoAberto marcas={{ novoHospital: 1 }} />
        </Tela>
        <Tela nome="Novo hospital" largura={820}
          descricao="Cadastro de um hospital que atende duas operadoras.">
          <ReplicaNovoHospital marcas={{ nome: 2, cidade: 3, operadoras: 4, contato: 5, salvar: 6 }} />
        </Tela>
      </ComoFazer>

      <ComoFazer
        titulo="Corrigir ou excluir um hospital"
        passos={[
          { n: 1, titulo: 'Abra a operadora', corpo: <>Clique no cartão dela. Os hospitais aparecem agrupados por cidade.</> },
          { n: 2, titulo: 'Clique no nome do hospital para editar', corpo: <>Abre o mesmo cadastro, já preenchido: nome, cidade, operadoras atendidas e contato. Tirar uma operadora desfaz o vínculo com ela.</> },
          { n: 3, titulo: 'Use a lixeira para excluir', corpo: <>Pede um segundo clique em <strong>Excluir</strong>, na própria linha. Se o hospital tem pacientes, a linha avisa quantos e o botão vira <strong>Mover e excluir</strong>: eles passam para <strong>Sem hospital</strong> e continuam no sistema, com o nome do hospital excluído registrado na timeline de cada um. A escala dele sai junto, e o aviso de sucesso diz o que foi movido e removido.</> },
          { n: 4, titulo: 'A engrenagem cuida da operadora', corpo: <>Renomeia a operadora ou a exclui. Renomear não mexe nos pacientes, hospitais e histórico dela. Excluir mostra antes o que sai junto: de qual hospital e de qual arquivo vieram os pacientes, e quem são eles.</> },
        ]}
      >
        <Tela nome="Operações" largura={900}
          descricao="CarePlus aberta, com os hospitais de Campinas e de São Paulo.">
          <ReplicaMalha marcas={{ cartao: 1, hospital: 2, excluir: 3, engrenagem: 4 }} />
        </Tela>
      </ComoFazer>

      <h3>Auditores</h3>
      <ul>
        <li>A lista tem busca por nome e filtro por tipo, com a contagem de cada categoria.</li>
        <li>Cada linha mostra o tipo, o e-mail de acesso (ou <strong>Sem acesso</strong>) e quantos
          hospitais o auditor cobre, com os atalhos <strong>Senha</strong> (só redefine a senha de
          quem já tem acesso), <strong>Pedir troca</strong> e <strong>Editar</strong>, e o menu{' '}
          <strong>⋮</strong> com <strong>Desativar acesso</strong> e{' '}
          <strong>Excluir auditor</strong>.</li>
        <li>Clicar na linha abre a ficha do auditor, com a <strong>escala de hospitais</strong>:
          em quais unidades ele atende e em qual serviço. O que já está na escala aparece marcado,
          para não ser incluído duas vezes.</li>
        <li>Um hospital pode atender várias operadoras sem que o auditor cubra todas. No
          cartão do hospital, o botão <strong>Operadoras</strong> abre a lista das que o hospital
          atende: marque as que ele cobre e clique em <strong>Salvar</strong>.</li>
        <li>Desativado, o auditor aparece com a etiqueta <strong>Desativado</strong> e some da
          lista até se marcar <strong>Mostrar desativados</strong>. Excluir é definitivo, mas os
          relatórios e visitas com o nome dele continuam no histórico.</li>
      </ul>

      <h3>Usuários de acesso</h3>
      <ul>
        <li>A busca procura por nome, e-mail ou nível, sem ligar para acentos.</li>
        <li>Os filtros ficam numa linha própria: <strong>Nível</strong>, com a contagem de cada
          papel; e <strong>Situação</strong> (ativas ou desativadas), quando há conta desativada. Com
          algum filtro ligado, a lista diz quantos aparecem do total e oferece{' '}
          <strong>Limpar filtros</strong>.</li>
        <li>A coluna <strong>Área</strong> diz se a conta enxerga toda a operação
          (<strong>Todos</strong>) ou só o que foi vinculado a ela: operadoras, no operacional;
          hospitais, no técnico; e, nos coordenadores, os hospitais recebidos na Distribuição de
          tarefas.</li>
        <li>Os atalhos da linha são <strong>Senha</strong>, <strong>Pedir troca</strong> e{' '}
          <strong>Editar</strong> (nome, papel e área, nas mesmas etapas do cadastro), e o
          menu <strong>⋮</strong> traz{' '}
          <strong>Desativar acesso</strong> e <strong>Excluir usuário</strong>. Desativar é
          reversível; a exclusão não, mas o histórico de ações da pessoa na trilha de auditoria é
          preservado. A própria conta não pode ser desativada nem excluída.</li>
        <li>O Editar traz também o campo <strong>Redefinir senha</strong>, que em branco mantém a
          atual. A área dos coordenadores não aparece nele: é definida na Distribuição de
          tarefas.</li>
        <li>Toda senha definida por aqui, no cadastro, no <strong>Senha</strong> ou no Editar, é
          provisória: no acesso seguinte a pessoa vê <strong>Crie sua senha</strong> e pode
          trocá-la por uma só dela.</li>
        <li><strong>Pedir troca</strong> leva a mesma tela <strong>Crie sua senha</strong> à
          pessoa sem você definir senha nenhuma: a atual continua valendo até ela escolher a
          nova. Quem está com o sistema aberto vê a tela ao recarregar a página. Enquanto a senha
          não é trocada, o botão aparece como <strong>Troca pedida</strong>, inclusive depois de
          um <strong>Senha</strong>. O atalho existe nas abas Auditores (só para quem tem acesso)
          e Usuários de acesso.</li>
      </ul>

      <h3>Hospitais e operadoras</h3>
      <p>Cadastro das unidades e das operadoras que cada uma atende.</p>
      <ul>
        <li>Um cartão por operadora, com o total de hospitais e de cidades. Aberto, mostra os
          hospitais <strong>agrupados por cidade</strong>.</li>
        <li>A <strong>busca localiza tanto operadoras quanto hospitais</strong>: procurar o nome de
          uma unidade também encontra a operadora que a atende.</li>
        <li><strong>Novo</strong> cria uma operadora (só o nome) ou um hospital. O{' '}
          <strong>+ Hospital</strong> do cartão cria o hospital já naquela operadora.</li>
        <li>O cadastro do hospital pede nome, cidade e ao menos uma operadora; contato e endereço
          são opcionais. Editar abre o mesmo cadastro, pelo nome do hospital na lista.</li>
        <li>Renomear uma operadora altera apenas o nome exibido. Os pacientes, hospitais e o
          histórico dela permanecem vinculados.</li>
        <li>A exclusão de operadora ou hospital exige confirmação. A de operadora mostra antes o
          que sai junto, hospital por hospital. <strong>Os pacientes dela são apagados de vez</strong>,
          com relatórios, eventos, CIDs e prorrogações, e por isso só o administrador a confirma,
          digitando o nome da operadora. O hospital que só atende essa operadora é excluído; o que
          atende outras só perde o vínculo. Depois disso, o censo que ainda trouxer paciente desse
          convênio o registra na operadora escolhida no envio. A de hospital nunca
          leva os pacientes junto: com o alerta confirmado, eles passam para{' '}
          <strong>Sem hospital</strong>, que não aparece nas listas de cadastro, não recebe censo
          e só é visto por quem não tem recorte de hospital ou de operadora. A escala do hospital
          sai junto.</li>
        <li>A <strong>cidade</strong> é o que agrupa os hospitais na escolha da
          escala.<SoGestao> No painel do Gestor, o recorte geográfico é a região, que no
          hospital cadastrado por aqui nasce igual à cidade.</SoGestao></li>
      </ul>
    </>
  )
}

export function ModuloConfiguracoes() {
  return (
    <>
      <h3>Objetivo</h3>
      <p>
        Definir, para cada operadora, <strong>a partir de quando um relatório passa a ser
        devido</strong> e <strong>de quanto em quanto tempo ele precisa se repetir</strong>. São
        essas duas definições que produzem os status, os alertas e os indicadores exibidos em todas
        as demais telas.
      </p>

      <h3>Quem acessa</h3>
      <p>
        Gestão e diretoria. É a tela que altera a régua de cobrança do contrato, por isso fica fora
        do alcance dos perfis de operação.
      </p>

      <h3>As duas regras que governam o sistema</h3>
      <p>Cada operadora tem regras próprias, e elas são aplicadas paciente a paciente.</p>

      <h4>1. Gatilho de monitoramento: quando o relatório passa a ser devido</h4>
      <p>
        Um paciente recém-internado ainda não exige relatório. O <strong>gatilho</strong> é a
        quantidade de dias de internação a partir da qual ele passa a exigir. Como a gravidade varia
        conforme o leito, o gatilho é definido separadamente para cada tipo.
      </p>
      <Tabela cabecalho={['Campo', 'O que define']} larguras={['210px']}>
        <tr><Key>UTI, CTI e unidade coronariana</Key>
          <td>Dias de internação em terapia intensiva até o relatório passar a ser exigido. Costuma
            ser o prazo mais curto, pela gravidade do caso.</td></tr>
        <tr><Key>Apartamento</Key><td>Dias de internação em apartamento até o relatório passar a ser exigido.</td></tr>
        <tr><Key>Enfermaria</Key><td>Dias de internação em enfermaria até o relatório passar a ser exigido.</td></tr>
        <tr><Key>Leito não identificado</Key>
          <td>Qual das regras acima aplicar quando o censo do hospital não informa o tipo de leito
            do paciente. Sem essa definição, o paciente ficaria sem regra.</td></tr>
      </Tabela>
      <p>
        Enquanto o paciente não atinge o gatilho do leito dele, nada é devido e ele aparece como{' '}
        <Chip tom="positive">Em dia</Chip>. Ao atingir, passa a ser cobrado: sem nenhum relatório
        registrado, torna-se <Chip tom="critical">Sem relatório</Chip>.
      </p>

      <h4>2. Janela entre relatórios: de quanto em quanto tempo ele se repete</h4>
      <p>
        Registrado o primeiro relatório, o paciente volta à conformidade, mas por tempo determinado.
        A <strong>janela</strong> é o prazo máximo entre uma visita de auditoria e a seguinte.
      </p>
      <Tabela cabecalho={['Campo', 'O que define']} larguras={['210px']}>
        <tr><Key>Janela entre relatórios</Key>
          <td>Prazo máximo, em dias, entre uma visita e a próxima. Ultrapassado esse prazo, o
            paciente passa a <Chip tom="warn">Vencido</Chip>.</td></tr>
        <tr><Key>Alerta antecipado</Key>
          <td>Quantos dias antes do vencimento o paciente já deve ser sinalizado, passando a{' '}
            <Chip tom="attention">Próximo a vencer</Chip>. Serve para a visita ser programada antes
            do prazo estourar, e não depois.</td></tr>
      </Tabela>

      <h4>3. Permanência prolongada</h4>
      <p>
        Independente do relatório, internações que se estendem demais merecem acompanhamento
        próprio. São dois marcos, definidos em dias, e um botão que liga ou desliga esses alertas na
        operadora. Eles alimentam os indicadores de permanência do Painel
        Operacional<SoGestao> e da Diretoria</SoGestao>.
      </p>

      <h4>4. Cobrança de censo</h4>
      <p>
        De quantos em quantos dias os hospitais da operadora mandam censo. O padrão é 1, todo dia.
        Com 5, depois do censo do dia 1º o próximo é o do dia 6; se ele não chegar, o hospital vai
        para os censos atrasados no dia 7. Um hospital com ritmo próprio tem a regra dele na ficha
        do hospital.
      </p>

      <h4>5. Situação da operadora</h4>
      <p>
        O botão que inclui ou retira a operadora do monitoramento e dos relatórios.
      </p>

      <Callout tipo="caution" titulo="Efeito imediato das alterações">
        Alterar um gatilho ou uma janela recalcula o status de <strong>todos os pacientes daquela
        operadora</strong>, inclusive os já internados. Encurtar a janela pode levar diversos
        pacientes à condição de vencido de uma só vez; alongá-la produz o efeito inverso.
      </Callout>

      <h3>Como a tela se organiza</h3>
      <p>A navegação ocorre em três níveis, do geral ao específico.</p>
      <Tabela cabecalho={['Nível', 'O que apresenta']} larguras={['175px']}>
        <tr><Key>Lista de operadoras</Key>
          <td>Todas as operadoras e a indicação de quais estão ativas. Permite criar uma nova.</td></tr>
        <tr><Key>Regras da operadora</Key>
          <td>Os cinco grupos descritos acima, além dos indicadores da operadora (internados,
            alertas, em dia e nível de serviço) e da lista de hospitais dela. O botão de salvar só é
            habilitado quando há alteração pendente.</td></tr>
        <tr><Key>Ficha do hospital</Key>
          <td>Indicadores da unidade, pacientes internados, escala de auditores, operadoras
            atendidas e dados cadastrais.</td></tr>
        <tr><Key>Regras de cobrança</Key>
          <td>Na ficha do hospital, aberta a partir de uma operadora. Permite que aquele hospital
            tenha prazos de relatório e cobrança de censo diferentes da operadora: censo a cada
            quantos dias, dias da semana com censo ou nenhuma cobrança. O que não for alterado segue a
            operadora. <strong>Personalizar</strong> abre os campos, e o cartão passa de{' '}
            <strong>Segue a operadora</strong> a <strong>Personalizada</strong>;{' '}
            <strong>Usar regras da operadora</strong> desfaz a exceção. Na lista de hospitais, quem
            tem regra própria aparece marcado.</td></tr>
        <tr><Key>Adicionar hospital</Key>
          <td>O botão <strong>Adicionar</strong> da lista de hospitais de uma operadora abre o
            cadastro completo (nome, cidade, contato e endereço), com o hospital já naquela
            operadora.</td></tr>
      </Tabela>
    </>
  )
}

export function ModuloMovimentacoes() {
  return (
    <>
      <h3>Objetivo</h3>
      <p>
        Registrar e permitir consultar tudo o que foi feito com os dados na plataforma, e acompanhar
        a atividade de cada conta. É a tela de prestação de contas e de investigação quando algo
        parece errado.
      </p>

      <h3>Quem acessa</h3>
      <p>
        O perfil analista, que existe justamente para observar. Os demais perfis não acessam a
        trilha. As contas de administrador e o que elas fizeram aparecem só para o administrador.
        A mesma trilha aparece, em ordem e por área, na tela <strong>Linha do tempo</strong>.
      </p>

      <Callout tipo="info" titulo="O que a trilha registra">
        Registra ações sobre os dados: relatórios, pacientes, censos, hospitais, operadoras,
        convênios, equipe, escalas, contas, tarefas e pendências pedidas à equipe, além da troca da
        própria senha e dos parâmetros da Distribuição de tarefas. A simples entrada no sistema não
        entra na trilha, porque a tela é
        sobre o que se fez com os dados, e não sobre quem entrou no sistema.
      </Callout>

      <h3>Período</h3>
      <p>
        Um seletor no topo vale para as duas abas, com as opções de hoje, 7 dias, 30 dias, 90 dias
        ou todo o histórico. Os períodos seguem o calendário de quem realiza a consulta.
      </p>

      <h3>Indicadores</h3>
      <Metrics>
        <Metric tom="brand" label="Movimentações" valor="Total no período" />
        <Metric tom="brand" label="Relatórios" valor="Registros de auditoria" />
        <Metric tom="positive" label="Censos" valor="Envios processados" />
        <Metric tom="attention" label="Cadastros" valor="Hospitais, operadoras, convênios, equipe e escala" />
        <Metric tom="critical" label="Falhas e negadas" valor="Tentativas recusadas" />
      </Metrics>

      <h3>Aba de movimentações</h3>
      <p>
        Os filtros são busca livre, por paciente, arquivo, e-mail ou hospital, além de usuário, tipo
        de registro e ação específica. As ações disponíveis mudam conforme o tipo escolhido.
      </p>
      <p>
        As colunas são quando, usuário, papel e ação. Cada linha pode ser expandida para mostrar os
        detalhes completos do registro, e há um atalho para filtrar tudo daquele usuário.
      </p>
      <p>
        O horário aparece em linguagem natural, como agora, há 5 min ou há 3 h, com a data e a hora
        completas logo abaixo; passadas 24 horas, fica só a data completa. Cada tipo de registro tem
        cor própria.
      </p>

      <h3>Aba de usuários</h3>
      <p>
        Uma linha por conta, com usuário, papel, estado, contagem de movimentações, relatórios,
        censos e cadastros no período, e a última movimentação. Os estados possíveis são{' '}
        <Chip tom="positive">Ativo</Chip>, <Chip tom="warn">Suspenso</Chip> e{' '}
        <Chip tom="neutral">Removido</Chip>.
      </p>
      <p>
        Clicar no nome do usuário leva à aba de movimentações já filtrada por ele. A aba é de
        consulta: as contas não são alteradas por aqui.
      </p>
    </>
  )
}

// Linha do tempo (24/11/2026): a trilha de Movimentações em ordem, por área. As
// áreas do Módulo 2 (Senhas, Contas, Fechamentos, Auditores) existem na tela, mas
// ficam fora deste texto até o módulo ser apresentado (pedido do usuário, 03/12/2026).
export function ModuloLinhaDoTempo() {
  return (
    <>
      <h3>Objetivo</h3>
      <p>
        Mostrar o que a equipe fez, em ordem, dia a dia: o ritmo dos registros, as áreas em que
        eles aconteceram e quem fez o quê. É a trilha de{' '}
        <strong>Movimentações</strong> em forma de linha do tempo, para acompanhar o dia, e não para
        investigar um registro.
      </p>

      <h3>Quem acessa</h3>
      <p>
        O perfil analista, o mesmo público de Movimentações. No menu, fica no grupo{' '}
        <strong>Painel</strong>. As contas de administrador e o que elas fizeram aparecem só para o
        administrador.
      </p>

      <h3>Como a tela se organiza</h3>
      <Tabela cabecalho={['Parte', 'O que mostra e como se usa']} larguras={['175px']}>
        <tr><Key>Ritmo</Key>
          <td>Registros por hora, no período <strong>Hoje</strong>, ou por dia, em 7 e 14 dias, com o
            fim de semana mais claro. Clicar numa coluna mostra só aquele trecho; o recorte aparece
            acima da lista, e o <strong>x</strong> o tira.</td></tr>
        <tr><Key>Áreas</Key>
          <td>Uma ficha por área, como Pacientes, Censos, Tarefas, Cadastros, Regras, Distribuição e
            Usuários, com o número de registros de cada uma. Clicar numa ficha recorta a lista;{' '}
            <strong>Tudo</strong> volta a mostrar todas.</td></tr>
        <tr><Key>Filtros</Key>
          <td>Período (<strong>Hoje</strong>, <strong>7 dias</strong> ou <strong>14 dias</strong>),{' '}
            <strong>Operadora</strong>, <strong>Quem fez</strong> e a busca por paciente, hospital ou
            texto. Os filtros se somam.</td></tr>
        <tr><Key>Lista</Key>
          <td>Os registros separados por dia, cada um com a hora, o ícone da área, o que foi feito e,
            embaixo, quem fez, o papel, o hospital e a operadora. A lista vem em partes:{' '}
            <strong>Mostrar mais</strong> traz as seguintes.</td></tr>
        <tr><Key>Quem mais registrou</Key>
          <td>As pessoas com mais registros no filtro. Clicar numa delas mostra só os registros
            dela.</td></tr>
        <tr><Key>Onde</Key>
          <td>Os hospitais com mais registros no filtro.</td></tr>
      </Tabela>

      <h3>Como ler cada registro</h3>
      <ul>
        <li>O ícone mostra a área, e a cor dele, o tipo do registro: verde para algo{' '}
          <strong>feito ou aprovado</strong>, amarelo para um <strong>ajuste, troca ou
          pedido</strong> e vermelho para uma <strong>recusa</strong>. O quadro{' '}
          <strong>Como ler</strong>, ao lado da lista, lembra isso.</li>
        <li>O registro <strong>riscado</strong> foi desfeito depois, e a etiqueta diz a hora em que
          isso aconteceu: uma alta desfeita, uma cobrança de censo desfeita ou um envio de censo
          revertido inteiro.</li>
        <li>A tela é de consulta: nada se altera por aqui. Para os detalhes completos de um
          registro, use Movimentações.</li>
      </ul>
    </>
  )
}

export function ModuloRegras() {
  return (
    <>
      <p>
        Para cada internação, o sistema compara três coisas: há quanto tempo o paciente está
        internado, qual o gatilho do tipo de leito dele e a data da visita do último relatório
        aprovado. Os prazos seguem as regras da operadora, ou as do hospital quando ele tem regra
        própria nela. Dessa comparação saem os status abaixo, com o rótulo que a pastilha mostra
        na tela.
      </p>

      <h3>Pacientes internados</h3>
      <Tabela cabecalho={['Status', 'Quando se aplica']} larguras={['205px']}>
        <tr><td><Chip tom="positive">Em Dia</Chip></td>
          <td>Duas situações: o paciente ainda não atingiu o gatilho correspondente ao seu leito,
            não havendo relatório devido; ou já foi visitado dentro da janela, sem vencimento
            próximo.</td></tr>
        <tr><td><Chip tom="critical">Sem Rel.</Chip></td>
          <td>Sem relatório: já atingiu o gatilho e nunca recebeu relatório.</td></tr>
        <tr><td><Chip tom="warn">Vencido</Chip></td>
          <td>O último relatório é mais antigo que a janela entre relatórios.</td></tr>
        <tr><td><Chip tom="attention">Próx. Vencer</Chip></td>
          <td>Próximo a vencer: o vencimento está dentro do prazo de alerta antecipado.</td></tr>
      </Tabela>

      <Callout tipo="info" titulo="Relatório aguardando aprovação">
        O relatório registrado pelo operacional ou pelo coordenador operacional só conta depois de
        aprovado: até lá, o prazo segue o último relatório aprovado. Enquanto ele espera, a
        pastilha do paciente internado mostra <strong>Aguardando aprovação</strong> no lugar do
        status, no Painel Operacional e na ficha do paciente. O relatório <strong>recusado</strong>{' '}
        nunca conta: o prazo continua no último relatório aprovado.
      </Callout>

      <Callout tipo="info" titulo="Prorrogação">
        A prorrogação aprovada não muda a pastilha: o status segue o último relatório. Ela muda o
        quadro de Tarefas. Enquanto corre, o paciente fica em <strong>Prorrogados</strong>, na aba
        Acompanhamento; quando a data final passa, ele volta para <strong>Sem relatório</strong>{' '}
        mesmo com o relatório no prazo, porque acabou a cobertura pedida. A prorrogação{' '}
        <strong>pausada</strong> não termina na data final e não devolve o paciente à fila; ao ser
        retomada, se a data final já passou, ela termina. A pausa marcada no relatório sem
        prorrogação em curso só marca o paciente
        (filtro <strong>Prorrogação pausada</strong> do Painel Operacional) e não muda o status.
      </Callout>

      <h3>Pacientes com alta</h3>
      <Tabela cabecalho={['Status', 'Quando se aplica']} larguras={['205px']}>
        <tr><td><Chip tom="positive">Alta OK</Chip></td>
          <td>Teve alta com o último relatório dentro da janela.</td></tr>
        <tr><td><Chip tom="critical">Alta s/Rel</Chip></td>
          <td>Teve alta sem nunca ter recebido relatório, mesmo que tenha saído antes de atingir
            o gatilho.</td></tr>
        <tr><td><Chip tom="warn">Alta Venc.</Chip></td>
          <td>Teve alta com o último relatório já fora da janela.</td></tr>
      </Tabela>
      <p>
        Na lista do Painel Operacional, quem já saiu aparece só com a pastilha{' '}
        <strong>Alta</strong>; o status da alta fica na ficha rápida e na ficha do paciente.
      </p>
      <p>
        Quando o paciente deixa de aparecer nos censos, o sistema registra a alta sozinho, com a
        data do último dia em que ele constou. Essa alta recebe um dos três status acima, como
        qualquer outra, e fica marcada na timeline da internação pelo evento{' '}
        <strong>Alta automática</strong>. Como não foi confirmada pelo hospital, merece
        verificação: se o paciente continua internado, <strong>Desfazer alta</strong>, no topo da
        ficha, o devolve à lista de internados.
      </p>

      <Callout tipo="rule" titulo="Não existe status de espera">
        Um paciente que ainda não atingiu o gatilho aparece como em dia, e não com um status próprio
        de espera. A razão é que nada é devido dele ainda: um rótulo separado sugeriria uma
        pendência que não existe e inflaria a lista de coisas a fazer.
      </Callout>

      <h3>Permanência prolongada</h3>
      <p>
        Independente do relatório, o sistema marca internações longas em dois níveis configuráveis
        por operadora (ou pelo hospital, quando ele tem regra própria), prolongada e avançada.
        Esses marcadores aparecem na coluna de permanência do Painel
        Operacional<SoGestao>, nos indicadores da Diretoria</SoGestao> e na etiqueta{' '}
        <strong>Longa permanência</strong> dos cards de Tarefas. São calculados apenas para
        pacientes ainda internados. O campo <strong>Permanência</strong>, do Painel
        Operacional, é outro corte: um mínimo de dias escolhido na hora (3, 7, 10, 15 ou 30), igual
        para todas as operadoras.
      </p>

      <h3>Data de referência</h3>
      <p>
        Os prazos de relatório usam uma data de referência do sistema, em geral o dia de
        hoje<SoGestao>, exibida no subtítulo do Dashboard da Diretoria</SoGestao>. É ela que
        garante que todas as telas concordem entre si sobre quantos dias se passaram.
      </p>
    </>
  )
}

export function ModuloProgresso() {
  return (
    <>
      <h3>Objetivo</h3>
      <p>
        Acompanhar <strong>o avanço da construção da própria plataforma</strong>, módulo a módulo:
        o que já está entregue, o que está sendo construído e o que ainda será. É informação sobre o
        projeto, e não sobre a operação de auditoria.
      </p>

      <h3>Quem acessa</h3>
      <p>
        <strong>Diretoria e administração</strong>, para acompanhar o andamento da obra. O conteúdo
        diz respeito ao que foi contratado e ao que já foi entregue, e por isso não alcança quem
        trabalha na assistência.
      </p>
      <p>
        Para a <strong>diretoria</strong>, a tela é de leitura. A <strong>administração</strong>{' '}
        ajusta o avanço dos módulos e mantém o resumo de atividades de cada um, como descrito
        abaixo.
      </p>

      <Callout tipo="info" titulo="Nenhum número desta tela vem da operação">
        Os percentuais são <strong>acompanhamento de obra</strong>, apurados na conferência do que
        já está construído, e não saem das internações, dos censos nem dos relatórios. A data da
        última conferência aparece na tela, para os números não serem lidos como se fossem de hoje.
      </Callout>

      <h3>Como a tela se organiza</h3>
      <p>
        O topo traz o <strong>avanço geral do projeto</strong>, que é a média dos módulos listados
        abaixo, e quantos módulos há em cada situação. Em seguida, a legenda das seis etapas e o
        quadro, dividido pelas <strong>fases do projeto</strong>, da Fase 1 à Fase 5, cada uma com
        a contagem de módulos. Os módulos são numerados na ordem das fases, do Módulo 0 ao
        Módulo 10.
      </p>
      <p>
        Cada módulo traz uma etiqueta com a sua <strong>situação</strong>, que é independente da
        fase:
      </p>
      <Tabela cabecalho={['Situação', 'O que indica']} larguras={['175px']}>
        <tr><Key>Em construção</Key><td>Módulos em desenvolvimento no momento.</td></tr>
        <tr><Key>Iniciados</Key><td>Módulos que já saíram do papel, mas ainda não estão em construção plena.</td></tr>
        <tr><Key>A construir</Key><td>Módulos previstos, com escopo definido e desenvolvimento ainda não começado.</td></tr>
        <tr><Key>A estudar</Key><td>Módulos ainda em avaliação, sem escopo fechado.</td></tr>
      </Tabela>

      <p>
        No alto da tela, <strong>Relatório da auditoria</strong> abre o documento de onde os
        módulos saíram: o porquê da ordem e o que cada bloco entrega. Lá,{' '}
        <strong>Imprimir ou salvar em PDF</strong> gera a cópia do documento e{' '}
        <strong>Voltar</strong> retorna ao quadro. Ao lado, <strong>Documentação técnica</strong>{' '}
        abre a descrição de como o sistema é montado: arquitetura, acesso e segurança, as APIs que
        ele expõe e os pontos que pedem atenção.
      </p>

      <h3>Chamados liberados</h3>
      <p>
        O bloco logo abaixo do avanço geral mostra, no mês escolhido, quantos chamados foram
        liberados em até <strong>5 dias corridos</strong> da abertura (o SLA dos chamados), o tempo
        médio até liberar, o que foi liberado e quantas notas de atualização foram publicadas. As
        tarefas internas contam nos liberados, e não no SLA. <strong>Em aberto agora</strong> não
        depende do mês.
      </p>

      <h3>As seis etapas de cada módulo</h3>
      <p>
        Todo módulo percorre a mesma trilha, e cada linha da tela mostra em qual ponto dela o módulo
        está. O percentual exibido é a média do avanço das seis etapas.
      </p>
      <ol>
        <li><strong>Escopo e proposta</strong></li>
        <li><strong>Aprovação do front</strong></li>
        <li><strong>Em desenvolvimento</strong></li>
        <li><strong>Entrega do módulo</strong></li>
        <li><strong>Testes e ajustes</strong></li>
        <li><strong>Entrega final</strong></li>
      </ol>
      <p>
        Cada etapa aparece como <strong>concluída</strong>, em andamento, com o percentual ao lado,
        ou não iniciada, e exibe as datas de <strong>início</strong> e <strong>até</strong> quando
        há prazo definido. Um resumo acima da trilha informa quantas das seis já foram concluídas e
        em qual etapa o módulo está. <strong>Mais de uma etapa pode estar em andamento ao mesmo
        tempo</strong>, porque na prática elas se sobrepõem: os testes começam antes de a entrega
        terminar. Módulo que ainda não começou exibe a mesma trilha, com as seis etapas por
        iniciar.
      </p>

      <h3>Duas etiquetas que aparecem na linha do módulo</h3>
      <Tabela cabecalho={['Etiqueta', 'O que indica']} larguras={['175px']}>
        <tr><Key>Ajustado</Key>
          <td>O valor exibido foi atualizado depois da conferência de origem, e é o mais recente. O
            nome de quem atualizou aparece ao passar o cursor.</td></tr>
        <tr><Key>Etapa estimada</Key>
          <td>A conferência registrou o percentual do módulo, mas não em qual etapa ele estava, e a
            posição na trilha foi deduzida do avanço. Esses módulos não devem ser lidos como
            apurados etapa a etapa. A etiqueta deixa de aparecer quando o módulo recebe uma
            atualização.</td></tr>
      </Tabela>

      <h3>Resumo detalhado das atividades</h3>
      <p>
        Os módulos com atividades registradas têm, no rodapé, o botão{' '}
        <strong>Resumo detalhado das atividades</strong>, com o número delas ao lado. Ele abre a lista do que foi feito naquele
        módulo, agrupada por semana e, dentro dela, por dia. A semana e o dia mais recentes abrem
        aberto, e os anteriores ficam recolhidos.
      </p>
      <Tabela cabecalho={['Ação', 'Como funciona']} larguras={['185px']}>
        <tr><Key>Adicionar atividade</Key>
          <td>Data (já vem com a de hoje), título, obrigatório, e descrição. A atividade entra no
            módulo da janela aberta. Publicar uma nota de atualização também registra a atividade,
            no módulo escolhido na nota.</td></tr>
        <tr><Key>Editar</Key>
          <td>O lápis da atividade abre o mesmo formulário, já preenchido.</td></tr>
        <tr><Key>Remover</Key>
          <td>A lixeira da atividade remove depois de confirmar.</td></tr>
      </Tabela>
      <p>
        Só a administração adiciona, edita e remove. A diretoria vê a mesma lista, sem esses
        botões.
      </p>

      <h3>Ajustar o avanço de um módulo</h3>
      <p>
        Só a administração. O lápis ao lado do percentual do módulo abre a edição: cada etapa ganha
        o campo de avanço, em percentual, e as datas de início e de previsão. O avanço do módulo,
        a média das seis etapas, é recalculado à vista enquanto se digita. <strong>Salvar</strong>{' '}
        grava e marca o módulo como <strong>ajustado</strong>; <strong>Cancelar</strong> descarta o
        que foi digitado. Num módulo já ajustado, <strong>Descartar ajuste</strong> remove o ajuste
        manual e volta ao valor da conferência.
      </p>

      <h3>De onde vêm os números</h3>
      <p>
        O ponto de partida é a <strong>conferência do que já está construído</strong>, feita contra
        o código, cuja data aparece no rodapé da tela. A partir dela o avanço é mantido em dia, e
        os módulos atualizados desse modo ficam marcados como{' '}
        <strong>ajustado</strong>, com o nome de quem os atualizou.
      </p>
      <p>
        Nenhum percentual é digitado diretamente: o do módulo é sempre a{' '}
        <strong>média das suas seis etapas</strong>, e o avanço geral do topo é a média dos módulos.
        É por isso que os números do topo e da lista nunca se contradizem, e que basta olhar a
        trilha de um módulo para entender o percentual dele. Os prazos, por sua vez, admitem tanto
        uma data quanto uma previsão aproximada, de modo que nem toda etapa traz um dia exato.
      </p>

      <Callout tipo="caution" titulo="A data do rodapé é a da conferência, não a do último ajuste">
        O rodapé informa a data da conferência que originou os números, e ela só muda quando há uma
        conferência nova. Uma atualização pontual de módulo não altera essa data, de modo que o
        rodapé pode indicar uma data anterior à do avanço mais recente exibido na lista.
      </Callout>
    </>
  )
}
