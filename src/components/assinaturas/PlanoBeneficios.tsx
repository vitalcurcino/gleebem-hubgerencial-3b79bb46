import { Clock, UserCheck, Zap } from "lucide-react";

const items = [
  {
    icon: Clock,
    title: "Atendimento 24h",
    text: "Consultas disponíveis a qualquer hora do dia ou da noite, inclusive feriados e finais de semana.",
  },
  {
    icon: UserCheck,
    title: "Médicos Qualificados",
    text: "Profissionais registrados no CRM, com experiência em telemedicina e atendimento humanizado.",
  },
  {
    icon: Zap,
    title: "Praticidade",
    text: "Sem filas, sem deslocamento. Consulte pelo celular ou computador de onde estiver.",
  },
];

export function PlanoBeneficios() {
  return (
    <section className="py-16 px-4 md:px-8 bg-[hsl(210,40%,98%)]">
      <div className="mx-auto max-w-7xl grid md:grid-cols-3 gap-8">
        {items.map((item) => (
          <div
            key={item.title}
            className="bg-white rounded-xl shadow-sm border border-border p-8 text-center"
          >
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
              <item.icon className="h-7 w-7 text-primary" />
            </div>
            <h3 className="text-lg font-bold text-foreground">{item.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{item.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
