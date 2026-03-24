export type FieldType =
  | "enumeration"
  | "string"
  | "double"
  | "integer"
  | "date"
  | "datetime"
  | "boolean"
  | "user"
  | "url"
  | "address";

export type FieldEntityType = "deal" | "contact" | "company" | "lead";

export interface FieldOption {
  id: string;
  value: string;
  sort: number;
  isDefault: boolean;
}

export interface CustomField {
  id: string;
  bitrixKey: string;
  label: string;
  type: FieldType;
  isMultiple: boolean;
  isRequired: boolean;
  isVisible: boolean;
  showInFilter: boolean;
  options?: FieldOption[];
  sort: number;
}

export interface NativeFieldDefinition {
  key: string;
  label: string;
  type: FieldType | "crm_status" | "crm_company" | "crm_contact" | "crm_currency";
  isMultiple?: boolean;
  isReadOnly?: boolean;
}

export interface NativeFieldConfig {
  key: string;
  label: string;
  isVisible: boolean;
  sort: number;
  options?: FieldOption[];
}

export interface FieldConfig {
  entityType: FieldEntityType;
  nativeFields: NativeFieldConfig[];
  customFields: CustomField[];
}

export const BITRIX_NATIVE_FIELDS: NativeFieldDefinition[] = [
  { key: "TITLE", label: "Nome do deal", type: "string" },
  { key: "STAGE_ID", label: "Fase do negócio", type: "crm_status" },
  { key: "SOURCE_ID", label: "Fonte", type: "crm_status" },
  { key: "SOURCE_DESCRIPTION", label: "Informações da fonte", type: "string" },
  { key: "OPPORTUNITY", label: "Valor total", type: "double" },
  { key: "PROBABILITY", label: "Probabilidade (%)", type: "integer" },
  { key: "ASSIGNED_BY_ID", label: "Pessoa responsável", type: "user" },
  { key: "COMPANY_ID", label: "Empresa", type: "crm_company" },
  { key: "CONTACT_IDS", label: "Contatos", type: "crm_contact", isMultiple: true },
  { key: "BEGINDATE", label: "Data de início", type: "date" },
  { key: "CLOSEDATE", label: "Data de término", type: "date" },
  { key: "COMMENTS", label: "Observação", type: "string" },
  { key: "CURRENCY_ID", label: "Moeda", type: "crm_currency" },
  { key: "DATE_CREATE", label: "Criado em", type: "datetime", isReadOnly: true },
  { key: "UTM_SOURCE", label: "Sistema de anúncios", type: "string" },
  { key: "UTM_CAMPAIGN", label: "Campanha UTM", type: "string" },
  { key: "UTM_MEDIUM", label: "Médio", type: "string" },
];

export const BITRIX_SOURCE_OPTIONS = [
  "Website form",
  "Outbound SDR",
  "Indicação interna",
  "Referral",
  "WhatsApp",
  "Evento presencial",
  "Campanha paga",
  "Parceiro",
];

const makeOption = (value: string, sort: number): FieldOption => ({
  id: `option-${sort}-${value}`,
  value,
  sort,
  isDefault: sort === 0,
});

export const CUSTOM_FIELDS: CustomField[] = [
  {
    id: "custom-cargo-decisor",
    bitrixKey: "UF_CRM_66EB496C47DD4",
    label: "Cargo do decisor",
    type: "enumeration",
    isMultiple: false,
    isRequired: false,
    isVisible: true,
    showInFilter: true,
    sort: 10,
    options: ["Diretor", "Gerente", "Coordenador/Supervisor", "Outro"].map(makeOption),
  },
  {
    id: "custom-segmento",
    bitrixKey: "UF_CRM_1753986356304",
    label: "Segmento",
    type: "enumeration",
    isMultiple: false,
    isRequired: true,
    isVisible: true,
    showInFilter: true,
    sort: 20,
    options: [
      "Educação",
      "Banco",
      "Provedor de Internet",
      "Indústria",
      "Varejo",
      "Comércio",
      "Escritório (contabilidade, assessoria, advocacia...)",
      "Apostas",
      "Atividade Física",
      "Clínica",
      "Supermercado",
      "Farmácia",
      "Serviço",
      "Tecnologia",
      "Alimentação",
      "Assistência",
      "Associação",
      "Serviços Financeiros",
      "Operadora de Saúde",
    ].map(makeOption),
  },
  {
    id: "custom-porte",
    bitrixKey: "UF_CRM_1737568204795",
    label: "Porte da empresa",
    type: "enumeration",
    isMultiple: false,
    isRequired: false,
    isVisible: true,
    showInFilter: true,
    sort: 30,
    options: [
      "Micro Empresa",
      "Pequena Empresa",
      "Média Empresa",
      "Grande Empresa",
      "Clientes-Chave",
    ].map(makeOption),
  },
  {
    id: "custom-dor-principal",
    bitrixKey: "UF_CRM_670540230C3E5",
    label: "Dor principal / motivo de interesse",
    type: "enumeration",
    isMultiple: false,
    isRequired: false,
    isVisible: true,
    showInFilter: true,
    sort: 40,
    options: [
      "Sofre com atestados",
      "Alta rotatividade",
      "Equipe desmotivada",
      "Quer se enquadrar na NR-1",
      "Quer uma solução para valorizar a equipe",
    ].map(makeOption),
  },
  {
    id: "custom-campanha-origem",
    bitrixKey: "UF_CRM_68262FCD553B4",
    label: "Campanha de origem",
    type: "enumeration",
    isMultiple: false,
    isRequired: false,
    isVisible: false,
    showInFilter: true,
    sort: 50,
    options: [
      "X5_Imersão",
      "G4_Yago",
      "LM_contabilidade",
      "ACE_base",
      "JRMBISS_empresas",
      "pagina_principal_site",
      "ANEB_2025",
      "banese_indicacao",
      "setembro-amarelo",
      "boinorolete_sp",
      "colaborador-vital",
    ].map(makeOption),
  },
  {
    id: "custom-sdr",
    bitrixKey: "UF_CRM_1729608468073",
    label: "SDR responsável / parceiro",
    type: "enumeration",
    isMultiple: false,
    isRequired: false,
    isVisible: true,
    showInFilter: true,
    sort: 60,
    options: [
      "Saulo e Gabriel",
      "Joaquim Neves",
      "Augusto Cesar",
      "Mika",
      "Ricardo Calazans",
      "Eduardo Reis",
      "Grupo FTP",
      "Vinicius Amarante",
      "Samuel Santana",
      "Dáger e Maria",
    ].map(makeOption),
  },
  {
    id: "custom-modalidade",
    bitrixKey: "UF_CRM_1737417162582",
    label: "Modalidade de licitação",
    type: "enumeration",
    isMultiple: false,
    isRequired: false,
    isVisible: false,
    showInFilter: true,
    sort: 70,
    options: ["Pregão Eletrônico", "Diálogo Competitivo", "Concorrência", "Dispensa", "Outro"].map(
      makeOption,
    ),
  },
  {
    id: "custom-esfera",
    bitrixKey: "UF_CRM_1737417343627",
    label: "Esfera governamental",
    type: "enumeration",
    isMultiple: false,
    isRequired: false,
    isVisible: false,
    showInFilter: true,
    sort: 80,
    options: ["Próprio (Municipal)", "Estadual", "Federal"].map(makeOption),
  },
  {
    id: "custom-processo",
    bitrixKey: "UF_CRM_1737417291227",
    label: "Número do processo licitatório",
    type: "string",
    isMultiple: false,
    isRequired: false,
    isVisible: false,
    showInFilter: true,
    sort: 90,
  },
  {
    id: "custom-edital",
    bitrixKey: "UF_CRM_1737417343627_URL",
    label: "Link do edital",
    type: "url",
    isMultiple: false,
    isRequired: false,
    isVisible: false,
    showInFilter: true,
    sort: 100,
  },
  {
    id: "custom-endereco",
    bitrixKey: "UF_CRM_1739895431948",
    label: "Endereço da empresa",
    type: "address",
    isMultiple: false,
    isRequired: false,
    isVisible: true,
    showInFilter: false,
    sort: 110,
  },
];

export const FIELD_ENTITY_LABELS: Record<FieldEntityType, string> = {
  deal: "Negociações",
  contact: "Contatos",
  company: "Empresas",
  lead: "Leads",
};
