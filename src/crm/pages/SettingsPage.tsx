import { ArrowRight, Cable, PanelLeft, Settings2, UserCog, Workflow } from "lucide-react";
import { Link } from "react-router-dom";

const cards = [
  { title: "Campos personalizados", description: "Configure campos nativos e UF_CRM do Bitrix.", to: "/crm/settings/fields", icon: Settings2 },
  { title: "Pipelines e etapas", description: "Edite etapas, probabilidades e regras do funil.", to: "/crm/pipeline", icon: PanelLeft },
  { title: "Usuários e permissões", description: "Defina papéis de gestor, vendedor e SDR.", to: "/admin", icon: UserCog },
  { title: "Integração Bitrix24", description: "Webhook, API key e status de sincronização.", to: "/crm/settings", icon: Cable },
  { title: "Automações", description: "Fluxos do n8n e disparos comerciais.", to: "/crm/settings", icon: Workflow },
];

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-950">Configurações</h1>
        <p className="mt-1 text-sm text-slate-500">Campos, pipelines, usuários, integrações e automações do CRM.</p>
      </header>

      <div className="grid gap-4 xl:grid-cols-2">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.title} to={card.to} className="rounded-3xl border border-slate-200 bg-white p-5 transition hover:-translate-y-0.5 hover:shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#eef4ff] text-[#1E6DEB]">
                    <Icon className="h-5 w-5" />
                  </div>
                  <p className="text-lg font-semibold text-slate-900">{card.title}</p>
                  <p className="mt-1 text-sm text-slate-500">{card.description}</p>
                </div>
                <ArrowRight className="h-5 w-5 text-slate-300" />
              </div>
            </Link>
          );
        })}
      </div>

      <section className="rounded-3xl border border-slate-200 bg-white p-5">
        <p className="text-lg font-semibold text-slate-900">Permissões por perfil</p>
        <div className="mt-4 grid gap-4 xl:grid-cols-3">
          {[
            ["Gestor", "Vê toda a operação, redistribui leads, acessa chat da equipe e relatórios completos."],
            ["Vendedor", "Vê e edita apenas os próprios negócios, conversas e agenda."],
            ["SDR", "Qualifica leads, converte oportunidades e acompanha pipeline em modo leitura."],
          ].map(([title, description]) => (
            <div key={title} className="rounded-2xl bg-slate-50 p-4">
              <p className="font-semibold text-slate-900">{title}</p>
              <p className="mt-2 text-sm text-slate-600">{description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
