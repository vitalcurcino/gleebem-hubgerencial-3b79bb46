import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { crmDeals, type CRMDeal } from "../data/crmMockData";
import { CUSTOM_FIELDS } from "../types/fields";
import type {
  Activity,
  Call,
  Deal,
  DealDocument,
  DealFile,
  DealInvoice,
  DealRecord,
  EmailRecord,
  InvoiceItem,
  Note,
  PipelineStage,
} from "../types/deal";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const createId = (prefix: string) =>
  `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

const cloneRecord = (record: DealRecord): DealRecord =>
  JSON.parse(JSON.stringify(record)) as DealRecord;

const stageMap: Record<CRMDeal["stage"], PipelineStage> = {
  qualificado: "qualified",
  contato: "contact_made",
  demo: "demo_scheduled",
  proposta: "proposal_made",
  negociacao: "negotiations_started",
};

const sourceByPriority: Record<CRMDeal["priority"], string[]> = {
  alta: ["Website form", "Inbound marketing"],
  media: ["Outbound SDR", "Indicação interna"],
  baixa: ["Base legada", "Follow-up comercial"],
};

const createMockRecord = (dealId: string): DealRecord => {
  const sourceDeal =
    crmDeals.find((deal) => deal.id === dealId) ??
    crmDeals.find((deal) => `deal-${deal.id}` === dealId);

  const title = sourceDeal?.title ?? `Negociação ${dealId}`;
  const company = sourceDeal?.company ?? "Empresa não identificada";
  const contact = sourceDeal?.contact ?? "Contato principal";
  const owner = sourceDeal?.owner ?? "Responsável comercial";
  const value = sourceDeal?.value ?? 9200;
  const products = sourceDeal?.products ?? ["Plano corporativo"];
  const stage = sourceDeal ? stageMap[sourceDeal.stage] : "proposal_made";
  const source = sourceDeal ? sourceByPriority[sourceDeal.priority] : ["Website form"];
  const nextAction =
    sourceDeal?.nextStep ?? "Definir próximo passo comercial com o decisor.";
  const score =
    sourceDeal?.priority === "alta" ? 88 : sourceDeal?.priority === "media" ? 72 : 58;
  const companySlug = company
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
  const contactEmail = `${contact
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")}@${companySlug || "empresa"}.com.br`;
  const ownerEmail = `${owner
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")}@gleebem.com.br`;
  const customFieldValues: Record<string, string | number | boolean | string[] | null> = {
    UF_CRM_66EB496C47DD4:
      sourceDeal?.priority === "alta" ? "Diretor" : sourceDeal?.priority === "media" ? "Gerente" : "Outro",
    UF_CRM_1753986356304:
      company.includes("Tecnologia")
        ? "Tecnologia"
        : company.includes("Telecom")
          ? "Provedor de Internet"
          : company.includes("Saude")
            ? "Operadora de Saúde"
            : "Serviço",
    UF_CRM_1737568204795:
      value >= 20000 ? "Média Empresa" : value >= 10000 ? "Pequena Empresa" : "Micro Empresa",
    UF_CRM_670540230C3E5:
      sourceDeal?.priority === "alta"
        ? "Quer uma solução para valorizar a equipe"
        : "Alta rotatividade",
    UF_CRM_68262FCD553B4: "pagina_principal_site",
    UF_CRM_1729608468073: "Eduardo Reis",
    UF_CRM_1737417162582: null,
    UF_CRM_1737417343627: null,
    UF_CRM_1737417291227: null,
    UF_CRM_1737417343627_URL: null,
    UF_CRM_1739895431948: `${company}, Brasil`,
  };

  return {
    deal: {
      id: dealId,
      title,
      company,
      contact,
      owner,
      value,
      acv: value * 12,
      arr: value * 12,
      mrr: value,
      score,
      stage,
      createdAt: "2026-02-18T10:30:00.000Z",
      source,
      nextAction,
      followerCount: 4,
      outcome: "open",
      nativeFieldValues: {
        TITLE: title,
        STAGE_ID: stage,
        SOURCE_ID: source,
        SOURCE_DESCRIPTION: nextAction,
        OPPORTUNITY: value,
        PROBABILITY: score,
        ASSIGNED_BY_ID: owner,
        COMPANY_ID: company,
        CONTACT_IDS: [contact],
        BEGINDATE: "2026-02-18",
        CLOSEDATE: "2026-03-31",
        COMMENTS: nextAction,
        CURRENCY_ID: "BRL",
        DATE_CREATE: "2026-02-18T10:30:00.000Z",
        UTM_SOURCE: "google",
        UTM_CAMPAIGN: "crm_gleebem_b2b",
        UTM_MEDIUM: "cpc",
      },
      customFieldValues,
    },
    activities: [
      {
        id: createId("activity"),
        type: "stage_change",
        title: `Negócio movido para a etapa atual de ${company}`,
        description: `A oportunidade ${title} avançou após validação comercial com ${company}.`,
        author: owner,
        createdAt: "2026-03-20T14:15:00.000Z",
      },
      {
        id: createId("activity"),
        type: "call",
        title: `Ligação de follow-up com ${contact}`,
        description: `Contato pediu revisão da proposta e detalhamento dos produtos ${products.join(", ")}.`,
        author: owner,
        createdAt: "2026-03-18T16:40:00.000Z",
      },
      {
        id: createId("activity"),
        type: "email",
        title: `E-mail comercial enviado para ${company}`,
        description: `Versão com proposta ajustada e próximo passo: ${nextAction}.`,
        author: owner,
        createdAt: "2026-03-17T11:10:00.000Z",
      },
      {
        id: createId("activity"),
        type: "task",
        title: `Tarefa concluída: revisar escopo de ${company}`,
        description: `Foram consolidadas as informações de implantação para ${contact}.`,
        author: owner,
        createdAt: "2026-03-15T09:00:00.000Z",
      },
      {
        id: createId("activity"),
        type: "note",
        title: `Nota interna sobre ${company}`,
        description: `Resumo do deal: ${nextAction}.`,
        author: owner,
        createdAt: "2026-03-13T13:55:00.000Z",
      },
    ],
    notes: [
      {
        id: createId("note"),
        body: `${company} quer seguir com ${products.join(" + ")} e validar a proposta final.`,
        author: owner,
        createdAt: "2026-03-18T16:45:00.000Z",
      },
      {
        id: createId("note"),
        body: `${contact} sinalizou aderência à tese comercial e pediu segurança no onboarding.`,
        author: owner,
        createdAt: "2026-03-14T12:20:00.000Z",
      },
    ],
    calls: [
      {
        id: createId("call"),
        contact,
        duration: 24,
        result: "connected",
        notes: `Discussão sobre escopo, produtos e implantação para ${company}.`,
        date: "2026-03-18T16:40:00.000Z",
        owner,
      },
      {
        id: createId("call"),
        contact,
        duration: 2,
        result: "voicemail",
        notes: "Recado deixado com pedido de retorno.",
        date: "2026-03-11T09:05:00.000Z",
        owner,
      },
    ],
    emails: [
      {
        id: createId("email"),
        from: ownerEmail,
        to: contactEmail,
        subject: `Proposta Gleebem | ${company}`,
        body: `${contact}, segue a proposta atualizada para ${company} com foco em ${products.join(", ")}.`,
        direction: "sent",
        date: "2026-03-17T11:10:00.000Z",
      },
      {
        id: createId("email"),
        from: contactEmail,
        to: ownerEmail,
        subject: `Re: Proposta Gleebem | ${company}`,
        body: `Recebi a proposta. Quero validar os detalhes financeiros e o próximo passo para ${company}.`,
        direction: "received",
        date: "2026-03-17T14:00:00.000Z",
      },
    ],
    files: [
      {
        id: createId("file"),
        name: `proposta-${companySlug || "deal"}.pdf`,
        size: 834512,
        type: "application/pdf",
        uploadedAt: "2026-03-17T11:08:00.000Z",
        url: "https://example.com/proposta.pdf",
      },
      {
        id: createId("file"),
        name: `benchmark-${companySlug || "deal"}.xlsx`,
        size: 183451,
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        uploadedAt: "2026-03-16T10:10:00.000Z",
        url: "https://example.com/benchmark.xlsx",
      },
    ],
    documents: [
      {
        id: createId("document"),
        name: `nda-${companySlug || "deal"}.pdf`,
        size: 214335,
        type: "application/pdf",
        uploadedAt: "2026-03-08T10:30:00.000Z",
        url: "https://example.com/nda.pdf",
        category: "nda",
        status: "signed",
      },
      {
        id: createId("document"),
        name: `contrato-${companySlug || "deal"}.pdf`,
        size: 523992,
        type: "application/pdf",
        uploadedAt: "2026-03-21T13:20:00.000Z",
        url: "https://example.com/contrato.pdf",
        category: "contract",
        status: "pending",
      },
      {
        id: createId("document"),
        name: `proposta-${companySlug || "deal"}-final.pdf`,
        size: 451102,
        type: "application/pdf",
        uploadedAt: "2026-03-17T11:08:00.000Z",
        url: "https://example.com/proposta-final.pdf",
        category: "proposal",
        status: "draft",
      },
    ],
    invoice: {
      status: "pending",
      items: [
        {
          id: createId("invoice"),
          service: products[0] ?? "Plano corporativo",
          qty: 1,
          unitPrice: value,
        },
        {
          id: createId("invoice"),
          service: products[1] ?? "Implantação comercial",
          qty: 1,
          unitPrice: Math.round(value * 0.12),
        },
      ],
    },
  };
};

const dealDb: Record<string, DealRecord> = {};

type RecordUpdater = (current: DealRecord) => DealRecord;

export const useDeal = (dealId: string) => {
  const queryClient = useQueryClient();
  const [record, setRecord] = useState<DealRecord | null>(null);
  const [pendingMutations, setPendingMutations] = useState(0);

  const query = useQuery({
    queryKey: ["deal", dealId],
    queryFn: async () => {
      await wait(700);
      if (!dealDb[dealId]) {
        dealDb[dealId] = createMockRecord(dealId);
      }
      return cloneRecord(dealDb[dealId]);
    },
    staleTime: Infinity,
  });

  useEffect(() => {
    if (query.data) {
      setRecord(query.data);
    }
  }, [query.data]);

  const commit = useCallback(
    async (updater: RecordUpdater) => {
      setPendingMutations((value) => value + 1);
      await wait(250);

      setRecord((current) => {
        if (!current) return current;
        const next = updater(current);
        dealDb[dealId] = cloneRecord(next);
        queryClient.setQueryData(["deal", dealId], cloneRecord(next));
        return next;
      });

      setPendingMutations((value) => Math.max(0, value - 1));
    },
    [dealId, queryClient],
  );

  const updateDeal = useCallback(
    async (patch: Partial<Deal>) => {
      await commit((current) => ({
        ...current,
        deal: { ...current.deal, ...patch },
      }));
    },
    [commit],
  );

  const updateNativeField = useCallback(
    async (fieldKey: string, value: string | number | boolean | string[] | null) => {
      await commit((current) => ({
        ...current,
        deal: {
          ...current.deal,
          nativeFieldValues: {
            ...current.deal.nativeFieldValues,
            [fieldKey]: value,
          },
        },
      }));
    },
    [commit],
  );

  const updateCustomField = useCallback(
    async (fieldKey: string, value: string | number | boolean | string[] | null) => {
      await commit((current) => ({
        ...current,
        deal: {
          ...current.deal,
          customFieldValues: {
            ...current.deal.customFieldValues,
            [fieldKey]: value,
          },
        },
      }));
    },
    [commit],
  );

  const updateStage = useCallback(
    async (stage: PipelineStage) => {
      await commit((current) => ({
        ...current,
        deal: { ...current.deal, stage },
        activities: [
          {
            id: createId("activity"),
            type: "stage_change",
            title: `Negócio movido para ${stage}`,
            description: "Atualização manual feita no detalhe da negociação.",
            author: current.deal.owner,
            createdAt: new Date().toISOString(),
          },
          ...current.activities,
        ],
      }));
    },
    [commit],
  );

  const markOutcome = useCallback(
    async (outcome: Deal["outcome"]) => {
      await updateDeal({ outcome });
    },
    [updateDeal],
  );

  const addActivity = useCallback(
    async (payload: {
      type: Activity["type"];
      title: string;
      description?: string;
    }) => {
      await commit((current) => ({
        ...current,
        activities: [
          {
            id: createId("activity"),
            author: current.deal.owner,
            createdAt: new Date().toISOString(),
            ...payload,
          },
          ...current.activities,
        ],
      }));
    },
    [commit],
  );

  const addNote = useCallback(
    async (body: string) => {
      await commit((current) => ({
        ...current,
        notes: [
          {
            id: createId("note"),
            body,
            author: current.deal.owner,
            createdAt: new Date().toISOString(),
          },
          ...current.notes,
        ],
      }));
    },
    [commit],
  );

  const updateNote = useCallback(
    async (noteId: string, body: string) => {
      await commit((current) => ({
        ...current,
        notes: current.notes.map((note) =>
          note.id === noteId ? { ...note, body } : note,
        ),
      }));
    },
    [commit],
  );

  const addCall = useCallback(
    async (payload: Omit<Call, "id">) => {
      await commit((current) => ({
        ...current,
        calls: [{ id: createId("call"), ...payload }, ...current.calls],
        activities: [
          {
            id: createId("activity"),
            type: "call",
            title: `Ligação registrada com ${payload.contact}`,
            description: payload.notes,
            author: payload.owner,
            createdAt: payload.date,
          },
          ...current.activities,
        ],
      }));
    },
    [commit],
  );

  const addEmail = useCallback(
    async (payload: Omit<EmailRecord, "id">) => {
      await commit((current) => ({
        ...current,
        emails: [{ id: createId("email"), ...payload }, ...current.emails],
        activities: [
          {
            id: createId("activity"),
            type: "email",
            title: `E-mail ${payload.direction === "sent" ? "enviado" : "recebido"}: ${payload.subject}`,
            description: payload.body,
            author: current.deal.owner,
            createdAt: payload.date,
          },
          ...current.activities,
        ],
      }));
    },
    [commit],
  );

  const addFiles = useCallback(
    async (incoming: FileList | File[]) => {
      const fileList = Array.from(incoming);
      await commit((current) => ({
        ...current,
        files: [
          ...fileList.map<DealFile>((file) => ({
            id: createId("file"),
            name: file.name,
            size: file.size,
            type: file.type || "application/octet-stream",
            uploadedAt: new Date().toISOString(),
            url: URL.createObjectURL(file),
          })),
          ...current.files,
        ],
      }));
    },
    [commit],
  );

  const addDocument = useCallback(
    async (payload: {
      file?: File;
      name: string;
      category: DealDocument["category"];
      status: DealDocument["status"];
    }) => {
      await commit((current) => ({
        ...current,
        documents: [
          {
            id: createId("document"),
            name: payload.name || payload.file?.name || "documento.pdf",
            size: payload.file?.size ?? 0,
            type: payload.file?.type || "application/pdf",
            uploadedAt: new Date().toISOString(),
            url: payload.file ? URL.createObjectURL(payload.file) : "#",
            category: payload.category,
            status: payload.status,
          },
          ...current.documents,
        ],
      }));
    },
    [commit],
  );

  const addInvoiceItem = useCallback(async () => {
    await commit((current) => ({
      ...current,
      invoice: {
        ...current.invoice,
        items: [
          ...current.invoice.items,
          {
            id: createId("invoice"),
            service: "Novo serviço",
            qty: 1,
            unitPrice: 0,
          },
        ],
      },
    }));
  }, [commit]);

  const updateInvoiceItem = useCallback(
    async (itemId: string, patch: Partial<InvoiceItem>) => {
      await commit((current) => ({
        ...current,
        invoice: {
          ...current.invoice,
          items: current.invoice.items.map((item) =>
            item.id === itemId ? { ...item, ...patch } : item,
          ),
        },
      }));
    },
    [commit],
  );

  const updateInvoiceStatus = useCallback(
    async (status: DealInvoice["status"]) => {
      await commit((current) => ({
        ...current,
        invoice: {
          ...current.invoice,
          status,
        },
      }));
    },
    [commit],
  );

  return {
    isLoading: query.isLoading || !record,
    isSaving: pendingMutations > 0,
    error: query.error,
    record,
    updateDeal,
    updateNativeField,
    updateCustomField,
    updateStage,
    markOutcome,
    addActivity,
    addNote,
    updateNote,
    addCall,
    addEmail,
    addFiles,
    addDocument,
    addInvoiceItem,
    updateInvoiceItem,
    updateInvoiceStatus,
  };
};
