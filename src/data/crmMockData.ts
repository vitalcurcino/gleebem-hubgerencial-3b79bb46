export type CRMSetupTask = {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  cta: string;
};

export type CRMPerson = {
  id: string;
  name: string;
  role: string;
  company: string;
  email: string;
  phone: string;
  owner: string;
  status: "quente" | "morno" | "frio";
  value: number;
};

export type CRMOrganization = {
  id: string;
  name: string;
  segment: string;
  city: string;
  employees: number;
  health: number;
  owner: string;
  openDeals: number;
};

export type CRMDeal = {
  id: string;
  title: string;
  company: string;
  contact: string;
  value: number;
  stage: "qualificado" | "contato" | "demo" | "proposta" | "negociacao";
  owner: string;
  priority: "alta" | "media" | "baixa";
  nextStep: string;
  products: string[];
};

export type CRMLeadMessage = {
  id: string;
  lead: string;
  channel: "site" | "whatsapp" | "instagram";
  company: string;
  lastMessage: string;
  status: "novo" | "em_atendimento" | "qualificado";
  assignee: string;
  updatedAt: string;
};

export type CRMActivity = {
  id: string;
  title: string;
  type: "call" | "meeting" | "task";
  contact: string;
  company: string;
  when: string;
  owner: string;
};

export const crmSetupTasks: CRMSetupTask[] = [
  {
    id: "1",
    title: "Importar base inicial",
    description: "Suba leads, empresas e historico comercial para acelerar a operacao.",
    completed: true,
    cta: "Base carregada"
  },
  {
    id: "2",
    title: "Configurar funil Gleebem",
    description: "Estruture as etapas do pipeline B2B para os ciclos de venda consultiva.",
    completed: true,
    cta: "Funil pronto"
  },
  {
    id: "3",
    title: "Criar playbook de atendimento",
    description: "Padronize mensagens de primeiro contato, diagnostico e proposta.",
    completed: false,
    cta: "Criar playbook"
  },
  {
    id: "4",
    title: "Ativar metas do time",
    description: "Defina meta mensal por executivo, volume e taxa de ganho.",
    completed: false,
    cta: "Definir metas"
  }
];

export const crmPeople: CRMPerson[] = [
  {
    id: "1",
    name: "Luana Torres",
    role: "Head de RH",
    company: "Minas Telecom",
    email: "luana@minastelecom.com.br",
    phone: "(31) 98888-1122",
    owner: "Alex Silva",
    status: "quente",
    value: 18500
  },
  {
    id: "2",
    name: "Ricardo Alves",
    role: "Diretor Comercial",
    company: "Nordeste Motos",
    email: "ricardo@nordestemotos.com.br",
    phone: "(79) 99911-0098",
    owner: "Barbara Costa",
    status: "morno",
    value: 9200
  },
  {
    id: "3",
    name: "Marta Nunes",
    role: "People Manager",
    company: "Tem Saude",
    email: "marta@temsaude.com.br",
    phone: "(27) 99877-4500",
    owner: "Alex Silva",
    status: "quente",
    value: 26400
  },
  {
    id: "4",
    name: "Caio Ribeiro",
    role: "CEO",
    company: "Sape Tecnologia",
    email: "caio@sapetec.com",
    phone: "(11) 97654-2201",
    owner: "Rebeca Melo",
    status: "frio",
    value: 5400
  }
];

export const crmOrganizations: CRMOrganization[] = [
  {
    id: "1",
    name: "Minas Telecom",
    segment: "Provedores",
    city: "Belo Horizonte",
    employees: 142,
    health: 82,
    owner: "Alex Silva",
    openDeals: 2
  },
  {
    id: "2",
    name: "Nordeste Motos",
    segment: "Varejo",
    city: "Aracaju",
    employees: 58,
    health: 61,
    owner: "Barbara Costa",
    openDeals: 1
  },
  {
    id: "3",
    name: "Sape Tecnologia",
    segment: "Tecnologia",
    city: "Vitoria",
    employees: 37,
    health: 74,
    owner: "Rebeca Melo",
    openDeals: 1
  }
];

export const crmDeals: CRMDeal[] = [
  {
    id: "1",
    title: "Plano Corporativo Minas Telecom",
    company: "Minas Telecom",
    contact: "Luana Torres",
    value: 18500,
    stage: "qualificado",
    owner: "Alex Silva",
    priority: "alta",
    nextStep: "Agendar diagnostico com financeiro",
    products: ["Saude corporativa", "Telemedicina"]
  },
  {
    id: "2",
    title: "Expansao Nordeste Motos",
    company: "Nordeste Motos",
    contact: "Ricardo Alves",
    value: 9200,
    stage: "contato",
    owner: "Barbara Costa",
    priority: "media",
    nextStep: "Validar numero de vidas e coparticipacao",
    products: ["Plano basico", "Odonto"]
  },
  {
    id: "3",
    title: "Programa de bem-estar Tem Saude",
    company: "Tem Saude",
    contact: "Marta Nunes",
    value: 26400,
    stage: "demo",
    owner: "Alex Silva",
    priority: "alta",
    nextStep: "Enviar proposta com opcional de psicologia",
    products: ["Beneficios flex", "Psicologia"]
  },
  {
    id: "4",
    title: "Pacote startup Sape Tecnologia",
    company: "Sape Tecnologia",
    contact: "Caio Ribeiro",
    value: 5400,
    stage: "proposta",
    owner: "Rebeca Melo",
    priority: "media",
    nextStep: "Negociar carencia e onboarding",
    products: ["Plano startup"]
  },
  {
    id: "5",
    title: "Renovacao Colina Contabil",
    company: "Colina Contabil",
    contact: "Bruna Lopes",
    value: 12800,
    stage: "negociacao",
    owner: "Barbara Costa",
    priority: "baixa",
    nextStep: "Concluir handoff para CS",
    products: ["Renovacao anual"]
  }
];

export const crmLeadMessages: CRMLeadMessage[] = [
  {
    id: "1",
    lead: "Vitor Thomaz",
    channel: "site",
    company: "VTX Distribuidora",
    lastMessage: "Quero entender como funciona o beneficio para 85 colaboradores.",
    status: "novo",
    assignee: "Alex Silva",
    updatedAt: "Agora"
  },
  {
    id: "2",
    lead: "Aline Prado",
    channel: "whatsapp",
    company: "Clinica Checkup",
    lastMessage: "Pode me mandar a proposta com telemedicina inclusa?",
    status: "em_atendimento",
    assignee: "Barbara Costa",
    updatedAt: "12 min"
  },
  {
    id: "3",
    lead: "Diego Matos",
    channel: "instagram",
    company: "Infinity Security",
    lastMessage: "Gostaria de marcar uma call para sexta.",
    status: "qualificado",
    assignee: "Rebeca Melo",
    updatedAt: "37 min"
  }
];

export const crmActivities: CRMActivity[] = [
  {
    id: "1",
    title: "Ligacao de qualificacao",
    type: "call",
    contact: "Luana Torres",
    company: "Minas Telecom",
    when: "Hoje, 10:30",
    owner: "Alex Silva"
  },
  {
    id: "2",
    title: "Reuniao de proposta",
    type: "meeting",
    contact: "Marta Nunes",
    company: "Tem Saude",
    when: "Hoje, 14:00",
    owner: "Alex Silva"
  },
  {
    id: "3",
    title: "Follow-up negociacao",
    type: "task",
    contact: "Caio Ribeiro",
    company: "Sape Tecnologia",
    when: "Amanha, 09:00",
    owner: "Rebeca Melo"
  },
  {
    id: "4",
    title: "Revisar proposta comercial",
    type: "task",
    contact: "Ricardo Alves",
    company: "Nordeste Motos",
    when: "Amanha, 16:00",
    owner: "Barbara Costa"
  }
];

export const crmInsightCards = [
  { label: "Receita em aberto", value: "R$ 59.500", delta: "+18%" },
  { label: "Taxa de ganho", value: "31%", delta: "+6 p.p." },
  { label: "Ciclo medio", value: "19 dias", delta: "-4 dias" },
  { label: "Leads novos", value: "126", delta: "+22%" }
];
