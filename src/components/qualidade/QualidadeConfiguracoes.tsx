import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Bell, Building2, CalendarClock, ChevronDown, Plus, Trash2, UserCog, X } from "lucide-react";
import { toast } from "sonner";

type Profile = { id: string; email: string | null; name: string | null };
type QualityArea = { id: string; name: string; manager_id: string | null };
type AreaManager = { area_id: string; manager_id: string };
type QualityCategory = { id: string; area_id: string; name: string };

interface NotificationRule {
  id: string;
  event: string;
  enabled: boolean;
  emails: string;
}

export function QualidadeConfiguracoes() {
  const [areas, setAreas] = useState<QualityArea[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [areaManagers, setAreaManagers] = useState<AreaManager[]>([]);
  const [categories, setCategories] = useState<QualityCategory[]>([]);
  const [newArea, setNewArea] = useState("");
  const [newCategoryByArea, setNewCategoryByArea] = useState<Record<string, string>>({});
  const [loadingAreas, setLoadingAreas] = useState(true);

  const [notifications, setNotifications] = useState<NotificationRule[]>([
    { id: "1", event: "Indicador fora da tolerancia", enabled: true, emails: "qualidade@empresa.com, gestor@empresa.com" },
    { id: "2", event: "Nova NC criada", enabled: true, emails: "qualidade@empresa.com" },
    { id: "3", event: "NC nao tratada ha 7 dias", enabled: true, emails: "qualidade@empresa.com, diretoria@empresa.com" },
    { id: "4", event: "Plano de acao atrasado", enabled: false, emails: "qualidade@empresa.com" },
    { id: "5", event: "Auditoria agendada (lembrete 3 dias)", enabled: true, emails: "qualidade@empresa.com" },
    { id: "6", event: "Lancamento de indicador pendente", enabled: true, emails: "" },
  ]);

  const [collectionPeriods] = useState([
    { frequency: "Diario", cutoff: "Ate 23:59 do dia", reminder: "08:00 do dia seguinte" },
    { frequency: "Semanal", cutoff: "Ate sexta-feira 18:00", reminder: "Segunda-feira 09:00" },
    { frequency: "Mensal", cutoff: "Ate dia 5 do mes seguinte", reminder: "Dia 3 do mes seguinte" },
  ]);

  const getCategoryErrorMessage = (error?: { code?: string; message?: string } | null) => {
    if (!error) return "Erro ao processar categoria";
    if (error.code === "42P01") return "A tabela de categorias ainda nao existe no banco. Aplique a migration de quality_area_categories.";
    if (error.code === "23505") return "Essa categoria ja esta cadastrada nesta area.";
    return error.message || "Erro ao processar categoria";
  };

  const loadAreas = async () => {
    setLoadingAreas(true);
    const [areasRes, managersRes, categoriesRes] = await Promise.all([
      supabase.from("quality_areas" as any).select("*").order("name"),
      supabase.from("quality_area_managers" as any).select("area_id, manager_id"),
      supabase.from("quality_area_categories" as any).select("id, area_id, name").order("name"),
    ]);
    if (areasRes.data) setAreas(areasRes.data as unknown as QualityArea[]);
    if (managersRes.data) setAreaManagers(managersRes.data as unknown as AreaManager[]);
    if (categoriesRes.error) {
      setCategories([]);
      toast.error(getCategoryErrorMessage(categoriesRes.error));
    } else if (categoriesRes.data) {
      setCategories(categoriesRes.data as unknown as QualityCategory[]);
    }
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
    const { error } = await supabase.from("quality_areas" as any).insert({ name: newArea.trim() } as any);
    if (error) {
      toast.error("Erro ao adicionar area");
      return;
    }
    toast.success("Area adicionada!");
    setNewArea("");
    loadAreas();
  };

  const removeArea = async (id: string) => {
    const { error } = await supabase.from("quality_areas" as any).delete().eq("id", id);
    if (error) {
      toast.error("Erro ao remover area");
      return;
    }
    toast.success("Area removida!");
    loadAreas();
  };

  const addCategory = async (areaId: string) => {
    const name = (newCategoryByArea[areaId] || "").trim();
    if (!name) return;

    const { error } = await supabase.from("quality_area_categories" as any).insert({ area_id: areaId, name } as any);
    if (error) {
      toast.error(getCategoryErrorMessage(error));
      return;
    }

    toast.success("Categoria adicionada!");
    setNewCategoryByArea((prev) => ({ ...prev, [areaId]: "" }));
    loadAreas();
  };

  const removeCategory = async (id: string) => {
    const { error } = await supabase.from("quality_area_categories" as any).delete().eq("id", id);
    if (error) {
      toast.error(getCategoryErrorMessage(error));
      return;
    }

    toast.success("Categoria removida!");
    loadAreas();
  };

  const toggleManager = async (areaId: string, managerId: string, checked: boolean) => {
    if (checked) {
      const { error } = await supabase.from("quality_area_managers" as any).insert({ area_id: areaId, manager_id: managerId } as any);
      if (error) {
        toast.error("Erro ao adicionar gestor");
        return;
      }
    } else {
      const { error } = await supabase.from("quality_area_managers" as any).delete().eq("area_id", areaId).eq("manager_id", managerId);
      if (error) {
        toast.error("Erro ao remover gestor");
        return;
      }
    }

    toast.success("Gestores atualizados!");
    loadAreas();
  };

  const getManagersForArea = (areaId: string) => {
    return areaManagers
      .filter((areaManager) => areaManager.area_id === areaId)
      .map((areaManager) => {
        const profile = profiles.find((item) => item.id === areaManager.manager_id);
        return profile ? { id: profile.id, label: profile.name || profile.email || "Sem nome" } : null;
      })
      .filter(Boolean) as { id: string; label: string }[];
  };

  const getCategoriesForArea = (areaId: string) => categories.filter((category) => category.area_id === areaId);
  const isManagerSelected = (areaId: string, managerId: string) => areaManagers.some((item) => item.area_id === areaId && item.manager_id === managerId);
  const toggleNotification = (id: string) => setNotifications((prev) => prev.map((notification) => (notification.id === id ? { ...notification, enabled: !notification.enabled } : notification)));

  return (
    <div className="space-y-5">
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><Building2 className="h-4 w-4" /> Areas, Categorias e Gestores</CardTitle>
          <CardDescription className="text-xs">Cadastre a area principal e as categorias que podem ser usadas no indicador.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input placeholder="Nome da area" value={newArea} onChange={(e) => setNewArea(e.target.value)} className="h-9" onKeyDown={(e) => e.key === "Enter" && addArea()} />
            <Button size="sm" onClick={addArea}><Plus className="h-4 w-4" /></Button>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Area</TableHead>
                <TableHead>Categorias</TableHead>
                <TableHead>Gestores</TableHead>
                <TableHead className="w-10"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {areas.map((area) => {
                const managers = getManagersForArea(area.id);
                const areaCategories = getCategoriesForArea(area.id);

                return (
                  <TableRow key={area.id}>
                    <TableCell className="text-sm font-medium">{area.name}</TableCell>
                    <TableCell>
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-1.5">
                          {areaCategories.map((category) => (
                            <Badge key={category.id} variant="outline" className="flex items-center gap-1 pr-1 text-xs">
                              {category.name}
                              <button onClick={() => removeCategory(category.id)} className="ml-0.5 rounded-full p-0.5 hover:bg-muted">
                                <X className="h-3 w-3" />
                              </button>
                            </Badge>
                          ))}
                          {areaCategories.length === 0 ? <span className="text-xs text-muted-foreground">Nenhuma categoria.</span> : null}
                        </div>
                        <div className="flex gap-2">
                          <Input
                            placeholder="Nova categoria"
                            value={newCategoryByArea[area.id] || ""}
                            onChange={(e) => setNewCategoryByArea((prev) => ({ ...prev, [area.id]: e.target.value }))}
                            className="h-8 text-xs"
                            onKeyDown={(e) => e.key === "Enter" && addCategory(area.id)}
                          />
                          <Button variant="outline" size="sm" className="h-8" onClick={() => addCategory(area.id)}>
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {managers.map((manager) => (
                          <Badge key={manager.id} variant="secondary" className="flex items-center gap-1 pr-1 text-xs">
                            <UserCog className="h-3 w-3" />
                            {manager.label}
                            <button onClick={() => toggleManager(area.id, manager.id, false)} className="ml-0.5 rounded-full p-0.5 hover:bg-muted">
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        ))}
                        <Popover>
                          <PopoverTrigger asChild>
                            <Button variant="outline" size="sm" className="h-7 gap-1 text-xs">
                              <Plus className="h-3 w-3" /> Adicionar
                              <ChevronDown className="h-3 w-3" />
                            </Button>
                          </PopoverTrigger>
                          <PopoverContent className="max-h-60 w-64 overflow-y-auto p-2" align="start">
                            <p className="px-2 py-1 text-xs font-medium text-muted-foreground">Selecione os gestores</p>
                            {profiles.map((profile) => (
                              <label key={profile.id} className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-accent">
                                <Checkbox checked={isManagerSelected(area.id, profile.id)} onCheckedChange={(checked) => toggleManager(area.id, profile.id, !!checked)} />
                                <span className="truncate">{profile.name || profile.email || "Sem nome"}</span>
                              </label>
                            ))}
                            {profiles.length === 0 ? <p className="px-2 py-2 text-xs text-muted-foreground">Nenhum colaborador encontrado.</p> : null}
                          </PopoverContent>
                        </Popover>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => removeArea(area.id)}>
                        <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {areas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
                    {loadingAreas ? "Carregando..." : "Nenhuma area cadastrada."}
                  </TableCell>
                </TableRow>
              ) : null}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><CalendarClock className="h-4 w-4" /> Periodos de Coleta</CardTitle>
          <CardDescription className="text-xs">Prazos e lembretes para lancamento de indicadores.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Frequencia</TableHead>
                <TableHead>Prazo</TableHead>
                <TableHead>Lembrete</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {collectionPeriods.map((collectionPeriod, index) => (
                <TableRow key={index}>
                  <TableCell className="text-sm font-medium">{collectionPeriod.frequency}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{collectionPeriod.cutoff}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{collectionPeriod.reminder}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base"><Bell className="h-4 w-4" /> Notificacoes por E-mail</CardTitle>
          <CardDescription className="text-xs">Configure alertas tecnicos enviados automaticamente.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {notifications.map((notification) => (
              <div key={notification.id} className="flex items-center justify-between gap-4 rounded-lg border border-border p-3">
                <div className="flex-1">
                  <p className="text-sm font-medium">{notification.event}</p>
                  <Input
                    placeholder="email1@empresa.com, email2@empresa.com"
                    value={notification.emails}
                    onChange={(e) => setNotifications((prev) => prev.map((item) => (item.id === notification.id ? { ...item, emails: e.target.value } : item)))}
                    className="mt-1 h-7 text-xs"
                  />
                </div>
                <Switch checked={notification.enabled} onCheckedChange={() => toggleNotification(notification.id)} />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
