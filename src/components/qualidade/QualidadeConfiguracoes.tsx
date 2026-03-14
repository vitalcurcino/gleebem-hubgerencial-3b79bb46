import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Trash2, Building2, Users, Bell, CalendarClock, UserCog } from "lucide-react";
import { toast } from "sonner";

type Profile = { id: string; email: string | null; name: string | null };
type QualityArea = { id: string; name: string; manager_id: string | null };

interface NotificationRule {
  id: string;
  event: string;
  enabled: boolean;
  emails: string;
}

export function QualidadeConfiguracoes() {
  const [areas, setAreas] = useState<QualityArea[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [newArea, setNewArea] = useState("");
  const [loadingAreas, setLoadingAreas] = useState(true);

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

  const loadAreas = async () => {
    setLoadingAreas(true);
    const { data } = await supabase
      .from("quality_areas" as any)
      .select("*")
      .order("name");
    if (data) setAreas(data as any as QualityArea[]);
    setLoadingAreas(false);
  };

  useEffect(() => {
    loadAreas();
    supabase.from("profiles").select("id, email, name").then(({ data }) => {
      if (data) setProfiles(data as Profile[]);
    });
  }, []);

  const addArea = async () => {
    if (!newArea.trim()) return;
    const { error } = await supabase
      .from("quality_areas" as any)
      .insert({ name: newArea.trim() } as any);
    if (error) {
      toast.error("Erro ao adicionar área");
    } else {
      toast.success("Área adicionada!");
      setNewArea("");
      loadAreas();
    }
  };

  const removeArea = async (id: string) => {
    const { error } = await supabase
      .from("quality_areas" as any)
      .delete()
      .eq("id", id);
    if (error) {
      toast.error("Erro ao remover área");
    } else {
      toast.success("Área removida!");
      loadAreas();
    }
  };

  const updateManager = async (areaId: string, managerId: string) => {
    const { error } = await supabase
      .from("quality_areas" as any)
      .update({ manager_id: managerId || null } as any)
      .eq("id", areaId);
    if (error) {
      toast.error("Erro ao atualizar gestor");
    } else {
      toast.success("Gestor atualizado!");
      loadAreas();
    }
  };

  const toggleNotification = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, enabled: !n.enabled } : n));
  };

  const getProfileLabel = (id: string | null) => {
    if (!id) return null;
    const p = profiles.find(pr => pr.id === id);
    return p ? (p.name || p.email || "Sem nome") : null;
  };

  return (
    <div className="space-y-5">
      {/* Áreas com Gestores */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2"><Building2 className="h-4 w-4" /> Áreas / Setores e Gestores</CardTitle>
          <CardDescription className="text-xs">Cada área pode ter um gestor responsável por acompanhar os indicadores.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input placeholder="Nome da área" value={newArea} onChange={e => setNewArea(e.target.value)} className="h-9" onKeyDown={e => e.key === "Enter" && addArea()} />
            <Button size="sm" onClick={addArea}><Plus className="h-4 w-4" /></Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Área</TableHead>
                <TableHead>Gestor</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {areas.map(a => (
                <TableRow key={a.id}>
                  <TableCell className="text-sm font-medium">{a.name}</TableCell>
                  <TableCell>
                    <Select
                      value={a.manager_id || "none"}
                      onValueChange={v => updateManager(a.id, v === "none" ? "" : v)}
                    >
                      <SelectTrigger className="h-8 w-[220px] text-xs">
                        <SelectValue placeholder="Selecionar gestor" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">
                          <span className="text-muted-foreground">Nenhum</span>
                        </SelectItem>
                        {profiles.map(p => (
                          <SelectItem key={p.id} value={p.id}>
                            <span className="flex items-center gap-1.5">
                              <UserCog className="h-3 w-3 text-muted-foreground" />
                              {p.name || p.email || "Sem nome"}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => removeArea(a.id)}>
                      <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {areas.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="text-center py-6 text-sm text-muted-foreground">
                    {loadingAreas ? "Carregando..." : "Nenhuma área cadastrada."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Períodos de Coleta */}
      <Card className="border-border bg-card shadow-sm">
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

      {/* Notificações */}
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2"><Bell className="h-4 w-4" /> Notificações por E-mail</CardTitle>
          <CardDescription className="text-xs">Configure alertas técnicos enviados automaticamente.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {notifications.map(n => (
              <div key={n.id} className="flex items-center justify-between gap-4 p-3 rounded-lg border border-border">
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
