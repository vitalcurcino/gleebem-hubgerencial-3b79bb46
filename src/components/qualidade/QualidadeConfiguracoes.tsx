import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Plus, Trash2, Building2, Bell, CalendarClock, UserCog, ChevronDown, X, Tags } from "lucide-react";
import { toast } from "sonner";

type Profile = { id: string; email: string | null; name: string | null };
type QualityArea = { id: string; name: string; manager_id: string | null };
type AreaManager = { area_id: string; manager_id: string };
type AreaCategory = { id: string; area_id: string; name: string };

interface NotificationRule {
  id: string;
  event: string;
  enabled: boolean;
  emails: string;
}

const NONE_VALUE = "__none__";

export function QualidadeConfiguracoes() {
  const [areas, setAreas] = useState<QualityArea[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [areaManagers, setAreaManagers] = useState<AreaManager[]>([]);
  const [areaCategories, setAreaCategories] = useState<AreaCategory[]>([]);

  const [newArea, setNewArea] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [selectedCategoryArea, setSelectedCategoryArea] = useState<string>(NONE_VALUE);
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
    const [areasRes, managersRes, categoriesRes] = await Promise.all([
      supabase.from("quality_areas" as any).select("*").order("name"),
      supabase.from("quality_area_managers" as any).select("area_id, manager_id"),
      supabase.from("quality_area_categories" as any).select("id, area_id, name").order("name"),
    ]);

    if (areasRes.data) setAreas(areasRes.data as unknown as QualityArea[]);
    if (managersRes.data) setAreaManagers(managersRes.data as unknown as AreaManager[]);
    if (categoriesRes.data) setAreaCategories(categoriesRes.data as unknown as AreaCategory[]);

    setLoadingAreas(false);
  };

  useEffect(() => {
    loadAreas();
    supabase.from("profiles").select("id, email, name").then(({ data }) => {
      if (data) setProfiles(data as Profile[]);
    });
  }, []);

  useEffect(() => {
    if (areas.length === 0) {
      setSelectedCategoryArea(NONE_VALUE);
      return;
    }

    const hasSelectedArea = areas.some((area) => area.id === selectedCategoryArea);
    if (!hasSelectedArea) {
      setSelectedCategoryArea(areas[0].id);
    }
  }, [areas, selectedCategoryArea]);

  const addArea = async () => {
    if (!newArea.trim()) return;

    const { error } = await supabase
      .from("quality_areas" as any)
      .insert({ name: newArea.trim() } as any);

    if (error) {
      toast.error("Erro ao adicionar área");
      return;
    }

    toast.success("Área adicionada!");
    setNewArea("");
    loadAreas();
  };

  const removeArea = async (id: string) => {
    const { error } = await supabase
      .from("quality_areas" as any)
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("Erro ao remover área");
      return;
    }

    toast.success("Área removida!");
    loadAreas();
  };

  const addCategory = async () => {
    const trimmedCategory = newCategory.trim();

    if (!trimmedCategory) {
      toast.error("Informe o nome da categoria");
      return;
    }

    if (selectedCategoryArea === NONE_VALUE) {
      toast.error("Selecione uma área para a categoria");
      return;
    }

    const { error } = await supabase
      .from("quality_area_categories" as any)
      .insert({
        area_id: selectedCategoryArea,
        name: trimmedCategory,
      } as any);

    if (error) {
      toast.error("Erro ao adicionar categoria");
      return;
    }

    toast.success("Categoria adicionada!");
    setNewCategory("");
    loadAreas();
  };

  const removeCategory = async (id: string) => {
    const { error } = await supabase
      .from("quality_area_categories" as any)
      .delete()
      .eq("id", id);

    if (error) {
      toast.error("Erro ao remover categoria");
      return;
    }

    toast.success("Categoria removida!");
    loadAreas();
  };

  const toggleManager = async (areaId: string, managerId: string, checked: boolean) => {
    if (checked) {
      const { error } = await supabase
        .from("quality_area_managers" as any)
        .insert({ area_id: areaId, manager_id: managerId } as any);

      if (error) {
        toast.error("Erro ao adicionar gestor");
        return;
      }
    } else {
      const { error } = await supabase
        .from("quality_area_managers" as any)
        .delete()
        .eq("area_id", areaId)
        .eq("manager_id", managerId);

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
      .filter((am) => am.area_id === areaId)
      .map((am) => {
        const profile = profiles.find((pr) => pr.id === am.manager_id);
        return profile ? { id: profile.id, label: profile.name || profile.email || "Sem nome" } : null;
      })
      .filter(Boolean) as { id: string; label: string }[];
  };

  const getCategoriesForArea = (areaId: string) => {
    return areaCategories.filter((category) => category.area_id === areaId);
  };

  const isManagerSelected = (areaId: string, managerId: string) => {
    return areaManagers.some((am) => am.area_id === areaId && am.manager_id === managerId);
  };

  const toggleNotification = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, enabled: !n.enabled } : n)));
  };

  return (
    <div className="space-y-5">
      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Building2 className="h-4 w-4" /> Áreas / Setores e Gestores
          </CardTitle>
          <CardDescription className="text-xs">
            Cada área pode ter um ou mais gestores responsáveis por acompanhar os indicadores.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex gap-2">
            <Input
              placeholder="Nome da área"
              value={newArea}
              onChange={(e) => setNewArea(e.target.value)}
              className="h-9"
              onKeyDown={(e) => e.key === "Enter" && addArea()}
            />
            <Button size="sm" onClick={addArea}>
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Área</TableHead>
                <TableHead>Gestores</TableHead>
                <TableHead className="w-10" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {areas.map((area) => {
                const managers = getManagersForArea(area.id);

                return (
                  <TableRow key={area.id}>
                    <TableCell className="text-sm font-medium">{area.name}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {managers.map((manager) => (
                          <Badge key={manager.id} variant="secondary" className="flex items-center gap-1 pr-1 text-xs">
                            <UserCog className="h-3 w-3" />
                            {manager.label}
                            <button
                              type="button"
                              onClick={() => toggleManager(area.id, manager.id, false)}
                              className="ml-0.5 rounded-full p-0.5 hover:bg-muted"
                            >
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
                              <label
                                key={profile.id}
                                className="flex cursor-pointer items-center gap-2 rounded px-2 py-1.5 text-sm hover:bg-accent"
                              >
                                <Checkbox
                                  checked={isManagerSelected(area.id, profile.id)}
                                  onCheckedChange={(checked) => toggleManager(area.id, profile.id, !!checked)}
                                />
                                <span className="truncate">{profile.name || profile.email || "Sem nome"}</span>
                              </label>
                            ))}
                            {profiles.length === 0 && (
                              <p className="px-2 py-2 text-xs text-muted-foreground">Nenhum colaborador encontrado.</p>
                            )}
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

              {areas.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} className="py-6 text-center text-sm text-muted-foreground">
                    {loadingAreas ? "Carregando..." : "Nenhuma área cadastrada."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Tags className="h-4 w-4" /> Categorias por Área
          </CardTitle>
          <CardDescription className="text-xs">
            Cadastre as categorias que serão usadas para classificar os indicadores de cada área.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-2 md:grid-cols-[220px_1fr_auto]">
            <Select value={selectedCategoryArea} onValueChange={setSelectedCategoryArea}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Selecione a área" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE_VALUE}>Selecione uma área</SelectItem>
                {areas.map((area) => (
                  <SelectItem key={area.id} value={area.id}>
                    {area.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input
              placeholder="Nome da categoria"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="h-9"
              onKeyDown={(e) => e.key === "Enter" && addCategory()}
            />

            <Button size="sm" onClick={addCategory} className="h-9 px-3">
              <Plus className="h-4 w-4" />
            </Button>
          </div>

          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Área</TableHead>
                <TableHead>Categorias</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {areas.map((area) => {
                const categories = getCategoriesForArea(area.id);

                return (
                  <TableRow key={area.id}>
                    <TableCell className="text-sm font-medium">{area.name}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {categories.length === 0 && (
                          <span className="text-xs text-muted-foreground">Sem categorias cadastradas</span>
                        )}

                        {categories.map((category) => (
                          <Badge key={category.id} variant="secondary" className="flex items-center gap-1 pr-1 text-xs">
                            {category.name}
                            <button
                              type="button"
                              onClick={() => removeCategory(category.id)}
                              className="ml-0.5 rounded-full p-0.5 hover:bg-muted"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}

              {areas.length === 0 && (
                <TableRow>
                  <TableCell colSpan={2} className="py-6 text-center text-sm text-muted-foreground">
                    {loadingAreas ? "Carregando..." : "Cadastre uma área para começar a organizar categorias."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarClock className="h-4 w-4" /> Períodos de Coleta
          </CardTitle>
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
              {collectionPeriods.map((cp, index) => (
                <TableRow key={index}>
                  <TableCell className="text-sm font-medium">{cp.frequency}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{cp.cutoff}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">{cp.reminder}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border-border bg-card shadow-sm">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Bell className="h-4 w-4" /> Notificações por E-mail
          </CardTitle>
          <CardDescription className="text-xs">Configure alertas técnicos enviados automaticamente.</CardDescription>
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
                    onChange={(e) =>
                      setNotifications((prev) =>
                        prev.map((current) =>
                          current.id === notification.id ? { ...current, emails: e.target.value } : current,
                        ),
                      )
                    }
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
