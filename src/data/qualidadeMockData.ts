import { format, subMonths } from "date-fns";

export interface QualityIndicatorMock {
  id: string;
  title: string;
  description: string;
  unit: string;
  direction: "higher_is_better" | "lower_is_better";
  target: number;
  warningThreshold: number; // % deviation from target that triggers yellow
  frequency: string;
  owner: string;
  category: string;
  history: { period: string; value: number }[];
}

function generateMonths(count: number): string[] {
  const months: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    months.push(format(subMonths(new Date(), i), "yyyy-MM"));
  }
  return months;
}

const months = generateMonths(12);

export const qualityIndicators: QualityIndicatorMock[] = [
  {
    id: "sat-cliente",
    title: "Satisfação do Cliente (CSAT)",
    description: "Índice de satisfação geral dos clientes atendidos no mês",
    unit: "%",
    direction: "higher_is_better",
    target: 90,
    warningThreshold: 10,
    frequency: "Mensal",
    owner: "CS",
    category: "Atendimento",
    history: months.map((p, i) => ({
      period: p,
      value: [82, 85, 87, 84, 89, 91, 88, 92, 90, 93, 91, 94][i],
    })),
  },
  {
    id: "retrabalho",
    title: "Índice de Retrabalho",
    description: "Percentual de entregas que exigiram retrabalho ou correção",
    unit: "%",
    direction: "lower_is_better",
    target: 5,
    warningThreshold: 40,
    frequency: "Mensal",
    owner: "Operações",
    category: "Processos",
    history: months.map((p, i) => ({
      period: p,
      value: [12, 10, 9, 8, 7.5, 6, 7, 5.5, 5, 4.8, 4.2, 3.9][i],
    })),
  },
  {
    id: "tempo-atendimento",
    title: "Tempo Médio de Atendimento",
    description: "Tempo médio para resolução de chamados em minutos",
    unit: "min",
    direction: "lower_is_better",
    target: 15,
    warningThreshold: 30,
    frequency: "Mensal",
    owner: "Suporte",
    category: "Atendimento",
    history: months.map((p, i) => ({
      period: p,
      value: [28, 25, 22, 20, 19, 18, 17, 16, 15, 14, 13, 12][i],
    })),
  },
  {
    id: "entregas-prazo",
    title: "Entregas no Prazo",
    description: "Percentual de entregas realizadas dentro do prazo acordado",
    unit: "%",
    direction: "higher_is_better",
    target: 95,
    warningThreshold: 5,
    frequency: "Mensal",
    owner: "Operações",
    category: "Processos",
    history: months.map((p, i) => ({
      period: p,
      value: [78, 80, 83, 85, 88, 90, 89, 92, 93, 94, 96, 97][i],
    })),
  },
  {
    id: "nps",
    title: "NPS (Net Promoter Score)",
    description: "Índice de lealdade e recomendação dos clientes",
    unit: "pts",
    direction: "higher_is_better",
    target: 70,
    warningThreshold: 15,
    frequency: "Mensal",
    owner: "CS",
    category: "Atendimento",
    history: months.map((p, i) => ({
      period: p,
      value: [45, 50, 52, 55, 58, 60, 62, 65, 68, 70, 72, 75][i],
    })),
  },
  {
    id: "nao-conformidades",
    title: "Não-Conformidades Abertas",
    description: "Quantidade de não-conformidades ainda sem tratamento",
    unit: "un",
    direction: "lower_is_better",
    target: 3,
    warningThreshold: 60,
    frequency: "Mensal",
    owner: "Qualidade",
    category: "Conformidade",
    history: months.map((p, i) => ({
      period: p,
      value: [14, 12, 10, 9, 8, 7, 6, 5, 4, 3, 3, 2][i],
    })),
  },
  {
    id: "taxa-resolucao",
    title: "Taxa de Resolução no 1º Contato",
    description: "Percentual de chamados resolvidos na primeira interação",
    unit: "%",
    direction: "higher_is_better",
    target: 80,
    warningThreshold: 10,
    frequency: "Mensal",
    owner: "Suporte",
    category: "Atendimento",
    history: months.map((p, i) => ({
      period: p,
      value: [55, 58, 60, 63, 65, 68, 70, 73, 75, 78, 80, 82][i],
    })),
  },
  {
    id: "absenteismo",
    title: "Absenteísmo da Equipe",
    description: "Percentual de ausências não programadas da equipe",
    unit: "%",
    direction: "lower_is_better",
    target: 3,
    warningThreshold: 50,
    frequency: "Mensal",
    owner: "RH",
    category: "Pessoas",
    history: months.map((p, i) => ({
      period: p,
      value: [6.5, 6, 5.8, 5.2, 4.8, 4.5, 4, 3.8, 3.5, 3.2, 3, 2.8][i],
    })),
  },
];

export type TrafficLight = "green" | "yellow" | "red";

export function getTrafficLight(indicator: QualityIndicatorMock): TrafficLight {
  const current = indicator.history[indicator.history.length - 1]?.value ?? 0;
  const { target, direction, warningThreshold } = indicator;

  if (direction === "higher_is_better") {
    if (current >= target) return "green";
    const deviation = ((target - current) / target) * 100;
    return deviation <= warningThreshold ? "yellow" : "red";
  } else {
    if (current <= target) return "green";
    const deviation = ((current - target) / target) * 100;
    return deviation <= warningThreshold ? "yellow" : "red";
  }
}

export function getTrend(indicator: QualityIndicatorMock): "up" | "down" | "stable" {
  const h = indicator.history;
  if (h.length < 2) return "stable";
  const prev = h[h.length - 2].value;
  const curr = h[h.length - 1].value;
  const diff = ((curr - prev) / prev) * 100;
  if (Math.abs(diff) < 1) return "stable";
  return diff > 0 ? "up" : "down";
}

export const trafficLightColors: Record<TrafficLight, string> = {
  green: "#22c55e",
  yellow: "#eab308",
  red: "#ef4444",
};
