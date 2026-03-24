import { useEffect, useMemo, useState } from "react";
import type { CRMDeal } from "../data/crmMockData";
import type { PipelineStage } from "../types/deal";

export type CrmPipelineStageConfig = {
  id: string;
  name: string;
  probability: number;
  rotting: boolean;
  dealStage: CRMDeal["stage"] | null;
};

const STORAGE_KEY = "gleebem-crm-pipeline-config";

export const DEFAULT_PIPELINE_CONFIG: CrmPipelineStageConfig[] = [
  { id: "qualificado", name: "Qualificado", probability: 100, rotting: false, dealStage: "qualificado" },
  { id: "contato", name: "Contato Feito", probability: 100, rotting: false, dealStage: "contato" },
  { id: "demo", name: "Demo Agendada", probability: 100, rotting: false, dealStage: "demo" },
  { id: "proposta", name: "Proposta Feita", probability: 100, rotting: false, dealStage: "proposta" },
  { id: "negociacao", name: "Negociação Iniciada", probability: 100, rotting: false, dealStage: "negociacao" },
];

const DEAL_STAGE_TO_CRM_STAGE: Record<PipelineStage, CRMDeal["stage"]> = {
  qualified: "qualificado",
  contact_made: "contato",
  demo_scheduled: "demo",
  proposal_made: "proposta",
  negotiations_started: "negociacao",
};

export const CRM_STAGE_TO_DEAL_STAGE: Record<CRMDeal["stage"], PipelineStage> = {
  qualificado: "qualified",
  contato: "contact_made",
  demo: "demo_scheduled",
  proposta: "proposal_made",
  negociacao: "negotiations_started",
};

const readConfig = () => {
  if (typeof window === "undefined") return DEFAULT_PIPELINE_CONFIG;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return DEFAULT_PIPELINE_CONFIG;

  try {
    return JSON.parse(raw) as CrmPipelineStageConfig[];
  } catch {
    return DEFAULT_PIPELINE_CONFIG;
  }
};

const saveConfig = (config: CrmPipelineStageConfig[]) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
};

export const useCrmPipelineConfig = () => {
  const [pipelineConfig, setPipelineConfigState] = useState<CrmPipelineStageConfig[]>(DEFAULT_PIPELINE_CONFIG);

  useEffect(() => {
    setPipelineConfigState(readConfig());
  }, []);

  const setPipelineConfig = (config: CrmPipelineStageConfig[]) => {
    setPipelineConfigState(config);
    saveConfig(config);
  };

  const crmStageLabels = useMemo(
    () =>
      pipelineConfig.reduce<Record<CRMDeal["stage"], string>>(
        (acc, stage) => {
          if (stage.dealStage) acc[stage.dealStage] = stage.name;
          return acc;
        },
        {
          qualificado: "Qualificado",
          contato: "Contato Feito",
          demo: "Demo Agendada",
          proposta: "Proposta Feita",
          negociacao: "Negociação Iniciada",
        },
      ),
    [pipelineConfig],
  );

  const dealStageLabels = useMemo(
    () =>
      (Object.keys(DEAL_STAGE_TO_CRM_STAGE) as PipelineStage[]).reduce<Record<PipelineStage, string>>(
        (acc, dealStage) => {
          acc[dealStage] = crmStageLabels[DEAL_STAGE_TO_CRM_STAGE[dealStage]];
          return acc;
        },
        {
          qualified: "Qualificado",
          contact_made: "Contato Feito",
          demo_scheduled: "Demo Agendada",
          proposal_made: "Proposta Feita",
          negotiations_started: "Negociação Iniciada",
        },
      ),
    [crmStageLabels],
  );

  return {
    pipelineConfig,
    setPipelineConfig,
    crmStageLabels,
    dealStageLabels,
  };
};
