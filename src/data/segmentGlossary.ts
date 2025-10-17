export const segmentGlossary = {
  "Campeões": {
    emoji: "🏆",
    definicao: "Clientes de altíssimo valor, recentes e muito frequentes. São seus melhores clientes.",
    comportamento: "Alta recência (R4-5), alta frequência (F4-5) e alto valor monetário (M4-5)",
    acaoSugerida: "Fidelizar e recompensar. Oferecer benefícios exclusivos e programas VIP.",
    color: "bg-emerald-100 border-emerald-300 text-emerald-900"
  },
  "Fiéis": {
    emoji: "💘",
    definicao: "Clientes leais com boa frequência e engajamento consistente.",
    comportamento: "Alta recência (R4-5), frequência moderada-alta (F3-4) e bom valor (M3-4)",
    acaoSugerida: "Aumentar ticket médio e frequência. Incentivos para se tornarem Campeões.",
    color: "bg-pink-100 border-pink-300 text-pink-900"
  },
  "Promissores": {
    emoji: "🚀",
    definicao: "Clientes com excelente potencial de crescimento e engajamento crescente.",
    comportamento: "Recência média-alta (R3-4), frequência média (F3) e valor médio (M3)",
    acaoSugerida: "Nutrir relacionamento com conteúdo personalizado. Incentivar compras maiores.",
    color: "bg-cyan-100 border-cyan-300 text-cyan-900"
  },
  "Em Potencial": {
    emoji: "🌟",
    definicao: "Clientes recentes que precisam de estímulo para aumentar frequência.",
    comportamento: "Alta recência (R3-4), baixa frequência (F1-2) e valor variável",
    acaoSugerida: "Campanha de engajamento e onboarding. Estimular primeira compra ou recompra.",
    color: "bg-teal-100 border-teal-300 text-teal-900"
  },
  "Novos": {
    emoji: "🆕",
    definicao: "Clientes que acabaram de chegar. Primeira impressão é crucial.",
    comportamento: "Recência baixa-média (R2-3), frequência alta (F3-5) e valor moderado",
    acaoSugerida: "Garantir primeira experiência excepcional. Programas de boas-vindas.",
    color: "bg-sky-100 border-sky-300 text-sky-900"
  },
  "Alto Risco": {
    emoji: "🔥",
    definicao: "Clientes valiosos que estão inativos. Situação crítica que requer ação imediata.",
    comportamento: "Baixa recência (R1-2), alta frequência histórica (F4-5) e alto valor (M4-5)",
    acaoSugerida: "URGENTE: Campanha agressiva de reativação. Ofertas personalizadas e comunicação executiva.",
    color: "bg-red-100 border-red-300 text-red-900"
  },
  "Hibernando": {
    emoji: "💤",
    definicao: "Clientes inativos há tempo considerável. ROI de reativação questionável.",
    comportamento: "Baixa recência (R1-2), frequência média-baixa (F2-3) e valor médio-baixo",
    acaoSugerida: "Avaliar custo-benefício de reativação. Campanhas de win-back com ofertas especiais.",
    color: "bg-zinc-100 border-zinc-300 text-zinc-900"
  },
  "Alerta": {
    emoji: "⚠️",
    definicao: "Clientes em situação de atenção. Requerem monitoramento próximo.",
    comportamento: "Padrões variados que indicam necessidade de atenção especial",
    acaoSugerida: "Monitorar indicadores de saúde. Intervenção preventiva antes que entrem em risco.",
    color: "bg-orange-100 border-orange-300 text-orange-900"
  },
  "Quase dormentes": {
    emoji: "🌙",
    definicao: "Clientes em processo de inativação. Última chance antes de perder.",
    comportamento: "Baixa recência, baixa frequência e baixo valor monetário",
    acaoSugerida: "Última tentativa de reativação. Avaliar se vale investimento.",
    color: "bg-violet-200 border-violet-300 text-violet-900"
  }
};

export type SegmentKey = keyof typeof segmentGlossary;