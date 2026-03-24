import { FileUp, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "../../components/ui/sheet";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { crmLeadMessages } from "../../data/crmMockData";
import type { CRMLead } from "../types/crm";

export default function LeadsPage() {
  const [search, setSearch] = useState("");
  const [segment, setSegment] = useState("all");
  const [sdr, setSdr] = useState("all");
  const [status, setStatus] = useState("all");
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);

  const leads = useMemo<CRMLead[]>(
    () =>
      crmLeadMessages.map((lead, index) => ({
        id: lead.id,
        name: lead.lead,
        email: `${lead.lead.toLowerCase().replace(/[^a-z0-9]+/g, ".")}@empresa.com.br`,
        company: lead.company,
        segment: index % 2 === 0 ? "Tecnologia" : "Serviços",
        campaign: index % 2 === 0 ? "pagina_principal_site" : "Outbound SDR",
        sdr: lead.assignee,
        status: lead.status === "novo" ? "novo" : lead.status === "qualificado" ? "qualificado" : "em_contato",
        phone: "(79) 99999-9999",
        notes: lead.lastMessage,
      })),
    [],
  );

  const visibleLeads = leads.filter((lead) => {
    const term = search.trim().toLowerCase();
    if (segment !== "all" && lead.segment !== segment) return false;
    if (sdr !== "all" && lead.sdr !== sdr) return false;
    if (status !== "all" && lead.status !== status) return false;
    if (!term) return true;
    return [lead.name, lead.email, lead.company].some((value) => value.toLowerCase().includes(term));
  });

  const selectedLead = leads.find((lead) => lead.id === selectedLeadId) ?? null;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Leads</h1>
          <p className="mt-1 text-sm text-slate-500">Captação, qualificação e conversão comercial em uma única fila.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="border-slate-200 bg-white text-slate-700">
            <FileUp className="mr-2 h-4 w-4" />
            Importar CSV
          </Button>
          <Button className="bg-[#1E6DEB] text-white hover:bg-[#185cc8]">
            <Plus className="mr-2 h-4 w-4" />
            Novo lead
          </Button>
        </div>
      </header>

      <div className="grid gap-3 rounded-3xl border border-slate-200 bg-white p-4 xl:grid-cols-[1.4fr_repeat(3,minmax(0,1fr))]">
        <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Buscar por nome, email ou empresa" className="border-slate-200 text-slate-900" />
        <Select value={segment} onValueChange={setSegment}>
          <SelectTrigger className="border-slate-200 text-slate-900"><SelectValue placeholder="Segmento" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os segmentos</SelectItem>
            <SelectItem value="Tecnologia">Tecnologia</SelectItem>
            <SelectItem value="Serviços">Serviços</SelectItem>
          </SelectContent>
        </Select>
        <Select value={sdr} onValueChange={setSdr}>
          <SelectTrigger className="border-slate-200 text-slate-900"><SelectValue placeholder="SDR" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os SDRs</SelectItem>
            {Array.from(new Set(leads.map((lead) => lead.sdr))).map((item) => <SelectItem key={item} value={item}>{item}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="border-slate-200 text-slate-900"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os status</SelectItem>
            <SelectItem value="novo">Novo</SelectItem>
            <SelectItem value="em_contato">Em contato</SelectItem>
            <SelectItem value="qualificado">Qualificado</SelectItem>
            <SelectItem value="perdido">Perdido</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
        <table className="min-w-full">
          <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.18em] text-slate-400">
            <tr>
              <th className="px-4 py-3">Nome / Email</th>
              <th className="px-4 py-3">Empresa</th>
              <th className="px-4 py-3">Segmento</th>
              <th className="px-4 py-3">Campanha de origem</th>
              <th className="px-4 py-3">SDR responsável</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {visibleLeads.map((lead) => (
              <tr key={lead.id} className="cursor-pointer border-b border-slate-100 hover:bg-slate-50" onClick={() => setSelectedLeadId(lead.id)}>
                <td className="px-4 py-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900">{lead.name}</p>
                    <p className="text-xs text-slate-500">{lead.email}</p>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-slate-700">{lead.company}</td>
                <td className="px-4 py-3 text-sm text-slate-700">{lead.segment}</td>
                <td className="px-4 py-3 text-sm text-slate-700">{lead.campaign}</td>
                <td className="px-4 py-3 text-sm text-slate-700">{lead.sdr}</td>
                <td className="px-4 py-3 text-sm text-slate-700">{lead.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Sheet open={Boolean(selectedLeadId)} onOpenChange={(open) => !open && setSelectedLeadId(null)}>
        <SheetContent className="w-full border-slate-200 bg-white sm:max-w-[420px]">
          {selectedLead && (
            <>
              <SheetHeader>
                <SheetTitle className="text-slate-900">{selectedLead.name}</SheetTitle>
              </SheetHeader>
              <div className="mt-6 space-y-4 text-sm">
                <div><p className="text-slate-400">Empresa</p><p className="font-medium text-slate-900">{selectedLead.company}</p></div>
                <div><p className="text-slate-400">E-mail</p><p className="font-medium text-slate-900">{selectedLead.email}</p></div>
                <div><p className="text-slate-400">Telefone</p><p className="font-medium text-slate-900">{selectedLead.phone}</p></div>
                <div><p className="text-slate-400">Observações</p><p className="font-medium text-slate-900">{selectedLead.notes}</p></div>
                <div className="grid gap-2 pt-3">
                  <Button className="bg-[#1E6DEB] text-white hover:bg-[#185cc8]">Converter em deal</Button>
                  <Button variant="outline" className="border-slate-200 text-slate-700">Atribuir SDR</Button>
                  <Button variant="outline" className="border-rose-200 text-rose-700 hover:bg-rose-50">Marcar como perdido</Button>
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
