import { Smartphone, CheckCircle2 } from "lucide-react";

const symptoms = [
  "Dor de cabeça",
  "Febre",
  "Infecção urinária",
  "Gripe e resfriado",
  "Dor muscular",
  "Sinusite",
  "Alergias",
  "Dor de garganta",
  "Problemas digestivos",
  "Orientações médicas",
];

export function PlanoQuandoUsar() {
  return (
    <section id="quando-usar" className="py-20 px-4 md:px-8">
      <div className="mx-auto max-w-7xl">
        <h2 className="text-3xl font-bold text-foreground text-center mb-4">
          Quando usar?
        </h2>
        <p className="text-center text-muted-foreground mb-12 max-w-2xl mx-auto">
          A telemedicina é indicada para diversas situações do dia a dia. Veja alguns exemplos:
        </p>

        <div className="flex flex-col md:flex-row items-center gap-12">
          {/* Mockup */}
          <div className="flex-1 flex justify-center">
            <div className="w-56 h-96 rounded-[2rem] bg-gradient-to-b from-primary/10 to-primary/5 border border-primary/20 flex items-center justify-center shadow-lg">
              <Smartphone className="h-20 w-20 text-primary/30" />
            </div>
          </div>

          {/* List */}
          <div className="flex-1">
            <div className="bg-white rounded-xl shadow-sm border border-border p-8">
              <h3 className="text-lg font-bold text-foreground mb-4">
                Consulte online para:
              </h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {symptoms.map((s) => (
                  <li key={s} className="flex items-center gap-2 text-sm text-foreground">
                    <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                    {s}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
