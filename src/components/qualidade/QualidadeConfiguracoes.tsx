import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Building2, Users, Bell, CalendarClock } from "lucide-react";
import { toast } from "sonner";

interface Area {
  id: string;
  name: string;
}

interface Responsible {
  id: string;
  name: string;
  email: string;
  area: string;
}

interface NotificationRule {
  id: string;
  event: string;
  enabled: boolean;
  emails: string;
}

export function QualidadeConfiguracoes() {
  const [areas, setAreas] = useState<Area[]>([
    { id: "1", name: "Operações" },
    { id: "2", name: "CS" },
    { id: "3", name: "TI" },
    { id: "4", name: "Atendimento" },
    { id: "5", name: "RH" },
    { id: "6", name: "Suporte" },
    { id: "7", name: "Financeiro" },
    { id: "8", name: "Qualidade" },
  ]);
  const [newArea, setNewArea] = useState("");

  const [responsibles, setResponsibles] = useState<Responsible[]>([
    { id: "1", name: "Carlos Silva", email: "carlos@empresa.com", area: "Operações" },
    { id: "2", name: "Ana Oliveira", email: "ana@empresa.com", area: "CS" },
    { id: "3", name: "Rafael Costa", email: "rafael@empresa.com", area: "TI" },
    { id: "4", name: "Juliana Santos", email: "juliana@empresa.com", area: "Atendimento" },
    { id: "5", name: "Marcos Lima", email: "marcos@empresa.com", area: "RH" },
    { id: "6", name: "Fernanda Rocha", email: "fernanda@empresa.com", area: "Suporte" },
    { id: "7", name: "Pedro Almeida", email: "pedro@empresa.com", area: "Financeiro" },
  ]);
  const [newResp, setNewResp] = useState({ name: "", email: "", area: "" });

  const [notifications, setNotifications] = useState<NotificationRule[]>([
    { id: "1", event: "Indicador fora da tolerância", enabled: true, emails: "qualidade@empresa.com, gestor@empresa.com" },
    { id: "2", event: "Nova NC criada", enabled: true, emails: "qualidade@empresa.com" },
    { id: "3", event: "NC não tratada há 7 dias", enabled: true, emails: "qualidade@empresa.com, diretoria@empresa.com" },
    { id: "4", event: "Plano de ação atrasado", enabled: false, emails: "qualidade@empresa.com" },
    { id: "5", event: "Auditoria agendada (lembrete 3 dias)", enabled: true, emails: "qualidade@empresa.com" },
    { id: "6", event: "Lançamento de indicador pendente", enabled: true, emails: "" },
  ]);

  const [collectionPeriods] = useState([
    { frequency: "Diário", cutoff: "Até 23:59 do dia", reminder: "08:00 do dia seguinte" },
    { frequency: "Semanal", cutoff: "Até sexta-feira 18:00", reminder: "Segunda-feira 09:00" },
    { frequency: "Mensal", cutoff: "Até dia 5 do mês seguinte", reminder: "Dia 3 do mês seguinte" },
  ]);

  const addArea = () => {
    if (!newArea.trim()) return;
    setAreas(prev => [...prev, { id: String(prev.length + 1), name: newArea.trim() }]);
    setNewArea("");
    toast.success("Área adicionada!");
  };

  const removeArea = (id: string) => {
    setAreas(prev => prev.filter(a => a.id !== id));
    toast.success("Área removida!");
  };

  const addResponsible = () => {
    if (!newResp.name.trim() || !newResp.email.trim()) return;
    setResponsibles(prev => [...prev, { id: String(prev.length + 1), ...newResp }]);
    setNewResp({ name: "", email: "", area: "" });
    toast.success("Responsável adicionado!");
  };

  const toggleNotification = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, enabled: !n.enabled } : n));
  };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Áreas/Setores */}
        <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2"><Building2 className="h-4 w-4" /> Áreas / Setores</CardTitle>
            <CardDescription className="text-xs">Áreas que podem ser associadas a indicadores, NCs e auditorias.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input placeholder="Nome da área" value={newArea} onChange={e => setNewArea(e.target.value)} className="h-9" onKeyDown={e => e.key === "Enter" && addArea()} />
              <Button size="sm" onClick={addArea}><Plus className="h-4 w-4" /></Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {areas.map(a => (
                <Badge key={a.id} variant="outline" className="text-xs px-2 py-1 gap-1">
                  {a.name}
                  <button onClick={() => removeArea(a.id)} className="ml-1 hover:text-red-500"><Trash2 className="h-3 w-3" /></button>
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Períodos de Coleta */}
        <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2"><CalendarClock className="h-4 w-4" /> Períodos de Coleta</CardTitle>
            <CardDescription className="text-xs">Prazos e lembretes para lançamento de indicadores.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Frequência</TableHead>
                  <TableHead>Prazo</TableHead>
                  <TableHead>Lembrete</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {collectionPeriods.map((cp, i) => (
                  <TableRow key={i}>
                    <TableCell className="text-sm font-medium">{cp.frequency}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{cp.cutoff}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{cp.reminder}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* Responsáveis */}
      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2"><Users className="h-4 w-4" /> Responsáveis</CardTitle>
          <CardDescription className="text-xs">Pessoas que podem ser atribuídas como responsáveis por indicadores, NCs e planos.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-2 md:flex-row">
            <Input placeholder="Nome" value={newResp.name} onChange={e => setNewResp(r => ({ ...r, name: e.target.value }))} className="h-9" />
            <Input placeholder="E-mail" value={newResp.email} onChange={e => setNewResp(r => ({ ...r, email: e.target.value }))} className="h-9" />
            <Input placeholder="Área" value={newResp.area} onChange={e => setNewResp(r => ({ ...r, area: e.target.value }))} className="h-9 w-40" />
            <Button size="sm" onClick={addResponsible}><Plus className="h-4 w-4 mr-1" /> Adicionar</Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>E-mail</TableHead>
                <TableHead>Área</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {responsibles.map(r => (
                <TableRow key={r.id}>
                  <TableCell className="text-sm">{r.name}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{r.email}</TableCell>
                  <TableCell><Badge variant="outline" className="text-[10px]">{r.area}</Badge></TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => { setResponsibles(prev => prev.filter(x => x.id !== r.id)); toast.success("Removido!"); }}>
                      <Trash2 className="h-3 w-3 text-muted-foreground hover:text-red-500" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Notificações */}
      <Card className="border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2"><Bell className="h-4 w-4" /> Notificações por E-mail</CardTitle>
          <CardDescription className="text-xs">Configure alertas técnicos enviados automaticamente.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {notifications.map(n => (
              <div key={n.id} className="flex items-center justify-between gap-4 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="flex-1">
                  <p className="text-sm font-medium">{n.event}</p>
                  <Input
                    placeholder="email1@empresa.com, email2@empresa.com"
                    value={n.emails}
                    onChange={e => setNotifications(prev => prev.map(x => x.id === n.id ? { ...x, emails: e.target.value } : x))}
                    className="h-7 mt-1 text-xs"
                  />
                </div>
                <Switch checked={n.enabled} onCheckedChange={() => toggleNotification(n.id)} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
