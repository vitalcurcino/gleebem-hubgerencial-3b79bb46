import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "../../integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Checkbox } from "../ui/checkbox";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "../ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Search, 
  Eye,
  UserPlus,
  UserMinus,
  Building2,
  FileSpreadsheet,
  Download,
  Timer,
  User,
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";

type Registration = {
  id: string;
  action_type: string;
  registration_type: string | null;
  full_name: string | null;
  cpf: string | null;
  company_name: string | null;
  status: string;
  created_at: string;
  birth_date: string | null;
  cellphone: string | null;
  email: string | null;
  holder_type: string | null;
  holder_cpf: string | null;
  selected_services: any;
  rejection_reason: string | null;
  file_name: string | null;
  file_url: string | null;
  assigned_to: string | null;
  assigned_at: string | null;
  resolved_at: string | null;
  sla_minutes: number | null;
  mother_name: string | null;
  address: string | null;
  neighborhood: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
};

export function VidaRegistrationsPanel() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedRegistration, setSelectedRegistration] = useState<Registration | null>(null);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const toggleSelectAll = useCallback((regs: Registration[]) => {
    setSelectedIds(prev => {
      if (prev.size === regs.length && regs.every(r => prev.has(r.id))) {
        return new Set();
      }
      return new Set(regs.map(r => r.id));
    });
  }, []);



  const { data: slaConfig } = useQuery({
    queryKey: ["sla-config"],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("sla_business_hours")
        .select("sla_target_minutes")
        .limit(1)
        .single();
      if (error) throw error;
      return data as { sla_target_minutes: number };
    },
  });

  const { data: registrations, isLoading, error: queryError } = useQuery({
    queryKey: ["vida-registrations", statusFilter],
    queryFn: async () => {
      let query = supabase
        .from("vida_registrations")
        .select("*")
        .order("created_at", { ascending: false });

      if (statusFilter !== "all") {
        query = query.eq("status", statusFilter);
      }

      const { data, error } = await query;
      if (error) {
        console.error("vida_registrations query error:", error);
        throw error;
      }
      return data as unknown as Registration[];
    },
  });

  // Get agent names for assigned_to UUIDs
  const agentIds = [...new Set(registrations?.map(r => r.assigned_to).filter(Boolean) || [])];
  const { data: agentProfiles } = useQuery({
    queryKey: ["agent-profiles", agentIds],
    queryFn: async () => {
      if (agentIds.length === 0) return [];
      const { data } = await supabase
        .from("profiles")
        .select("id, name, email")
        .in("id", agentIds as string[]);
      return data || [];
    },
    enabled: agentIds.length > 0,
  });

  const agentNameMap = new Map(
    agentProfiles?.map((p) => [p.id, p.name || p.email || "Ã¢â‚¬â€"]) || []
  );

  const slaTarget = slaConfig?.sla_target_minutes || 120;

  const notifyRegistrationStatus = async (registrationId: string, status: string, rejectionReason?: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      await supabase.functions.invoke("notify-registration-status", {
        body: { registrationId, status, rejectionReason },
        headers: {
          Authorization: `Bearer ${session?.access_token}`,
        },
      });
    } catch (err) {
      console.warn("Failed to send notification:", err);
    }
  };

  const approveMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("vida_registrations")
        .update({ 
          status: "aprovado", 
          approved_at: new Date().toISOString() 
        })
        .eq("id", id);
      if (error) throw error;
      // Fire-and-forget notification
      notifyRegistrationStatus(id, "aprovado");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vida-registrations"] });
      toast.success("Cadastro aprovado!");
      setSelectedRegistration(null);
    },
    onError: () => {
      toast.error("Erro ao aprovar cadastro");
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { error } = await supabase
        .from("vida_registrations")
        .update({ 
          status: "negado", 
          rejection_reason: reason 
        })
        .eq("id", id);
      if (error) throw error;
      // Fire-and-forget notification
      notifyRegistrationStatus(id, "negado", reason);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vida-registrations"] });
      toast.success("Cadastro negado");
      setRejectDialogOpen(false);
      setRejectionReason("");
      setSelectedRegistration(null);
    },
    onError: () => {
      toast.error("Erro ao negar cadastro");
    },
  });

  const filteredRegistrations = registrations?.filter((reg) => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      reg.full_name?.toLowerCase().includes(searchLower) ||
      reg.cpf?.includes(search) ||
      reg.company_name?.toLowerCase().includes(searchLower)
    );
  });

  const exportSelectedToCSV = useCallback(() => {
    if (!filteredRegistrations || selectedIds.size === 0) return;
    const rows = filteredRegistrations.filter(r => selectedIds.has(r.id));
    const headers = [
      "Tipo", "Nome", "CPF", "Empresa", "Status", "E-mail", "Celular",
      "Data Nascimento", "Nome da MÃƒÂ£e", "Tipo Titular", "CPF Titular",
      "EndereÃƒÂ§o", "Bairro", "Cidade", "Estado", "CEP", "ServiÃƒÂ§os", "Data CriaÃƒÂ§ÃƒÂ£o"
    ];
    const csvRows = rows.map(r => [
      r.action_type === "cadastro" ? "Cadastro" : "Cancelamento",
      r.full_name || "",
      r.cpf || "",
      r.company_name || "",
      r.status,
      r.email || "",
      r.cellphone || "",
      r.birth_date ? format(new Date(r.birth_date), "dd/MM/yyyy") : "",
      r.mother_name || "",
      r.holder_type || "",
      r.holder_cpf || "",
      r.address || "",
      r.neighborhood || "",
      r.city || "",
      r.state || "",
      r.zip_code || "",
      Array.isArray(r.selected_services) ? r.selected_services.join("; ") : "",
      format(new Date(r.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR }),
    ].map(v => `"${String(v).replace(/"/g, '""')}"`));

    const bom = "\uFEFF";
    const csv = bom + [headers.join(","), ...csvRows.map(r => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `cadastros_${format(new Date(), "yyyy-MM-dd_HHmm")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${rows.length} cadastro(s) exportado(s)`);
  }, [filteredRegistrations, selectedIds]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "aprovado":
        return <Badge className="bg-blue-500/20 text-blue-600 border-blue-500/30">Aprovado</Badge>;
      case "negado":
        return <Badge variant="destructive">Negado</Badge>;
      default:
        return <Badge className="bg-yellow-500/20 text-yellow-600 border-yellow-500/30">Pendente</Badge>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "aprovado":
        return <CheckCircle2 className="h-4 w-4 text-blue-500" />;
      case "negado":
        return <XCircle className="h-4 w-4 text-destructive" />;
      default:
        return <Clock className="h-4 w-4 text-yellow-500" />;
    }
  };

  const stats = {
    total: registrations?.length || 0,
    pendentes: registrations?.filter((r) => r.status === "pendente").length || 0,
    aprovados: registrations?.filter((r) => r.status === "aprovado").length || 0,
    negados: registrations?.filter((r) => r.status === "negado").length || 0,
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">Total</p>
          </CardContent>
        </Card>
        <Card className="border-yellow-500/30">
          <CardContent className="pt-4">
            <div className="text-2xl font-bold text-yellow-600">{stats.pendentes}</div>
            <p className="text-xs text-muted-foreground">Pendentes</p>
          </CardContent>
        </Card>
        <Card className="border-blue-500/30">
          <CardContent className="pt-4">
            <div className="text-2xl font-bold text-blue-600">{stats.aprovados}</div>
            <p className="text-xs text-muted-foreground">Aprovados</p>
          </CardContent>
        </Card>
        <Card className="border-destructive/30">
          <CardContent className="pt-4">
            <div className="text-2xl font-bold text-destructive">{stats.negados}</div>
            <p className="text-xs text-muted-foreground">Negados</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Cadastros de Vidas</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nome, CPF ou empresa..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                <SelectItem value="pendente">Pendentes</SelectItem>
                <SelectItem value="aprovado">Aprovados</SelectItem>
                <SelectItem value="negado">Negados</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {selectedIds.size > 0 && (
            <div className="flex items-center gap-3 mb-4 p-3 bg-muted rounded-lg">
              <span className="text-sm font-medium">{selectedIds.size} selecionado(s)</span>
              <Button size="sm" variant="outline" className="gap-2" onClick={exportSelectedToCSV}>
                <Download className="h-4 w-4" />
                Exportar CSV
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())}>
                Limpar seleÃƒÂ§ÃƒÂ£o
              </Button>
            </div>
          )}

          {/* Table */}
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Carregando...</div>
          ) : queryError ? (
            <div className="text-center py-8 text-destructive text-sm">
              Erro ao carregar cadastros: {(queryError as any)?.message || String(queryError)}
            </div>
          ) : filteredRegistrations?.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              Nenhum cadastro encontrado
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-10">
                      <Checkbox
                        checked={filteredRegistrations && filteredRegistrations.length > 0 && filteredRegistrations.every(r => selectedIds.has(r.id))}
                        onCheckedChange={() => filteredRegistrations && toggleSelectAll(filteredRegistrations)}
                      />
                    </TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Nome</TableHead>
                    <TableHead className="hidden md:table-cell">Empresa</TableHead>
                    <TableHead className="hidden md:table-cell">Agente</TableHead>
                    <TableHead className="hidden md:table-cell">Data</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden lg:table-cell">SLA</TableHead>
                    <TableHead className="text-right">AÃƒÂ§ÃƒÂµes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRegistrations?.map((reg) => (
                    <TableRow key={reg.id} className={reg.registration_type === 'importacao' ? 'bg-muted/30' : ''}>
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          checked={selectedIds.has(reg.id)}
                          onCheckedChange={() => toggleSelect(reg.id)}
                        />
                      </TableCell>
                      <TableCell>
                        {reg.registration_type === 'importacao' ? (
                          <FileSpreadsheet className="h-4 w-4 text-primary" />
                        ) : reg.action_type === "cadastro" ? (
                          <UserPlus className="h-4 w-4 text-blue-500" />
                        ) : (
                          <UserMinus className="h-4 w-4 text-destructive" />
                        )}
                      </TableCell>
                      <TableCell>
                        {reg.registration_type === 'importacao' ? (
                          <div>
                            <p className="font-medium text-primary">ImportaÃƒÂ§ÃƒÂ£o por planilha</p>
                            <p className="text-xs text-muted-foreground truncate max-w-[180px]">{reg.file_name || '-'}</p>
                          </div>
                        ) : (
                          <div>
                            <p className="font-medium">{reg.full_name || "-"}</p>
                            <p className="text-xs text-muted-foreground">{reg.cpf}</p>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-3 w-3 text-muted-foreground" />
                          <span className="text-sm">{reg.company_name || "-"}</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        <div className="flex items-center gap-1">
                          <User className="h-3 w-3 text-muted-foreground" />
                          <span className="text-sm">{reg.assigned_to ? agentNameMap.get(reg.assigned_to) || "Ã¢â‚¬â€" : "Ã¢â‚¬â€"}</span>
                        </div>
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {format(new Date(reg.created_at), "dd/MM/yy HH:mm", { locale: ptBR })}
                      </TableCell>
                      <TableCell>{getStatusBadge(reg.status)}</TableCell>
                      <TableCell className="hidden lg:table-cell">
                        {reg.sla_minutes != null ? (
                          <Badge variant={reg.sla_minutes <= slaTarget ? "default" : "destructive"}>
                            {reg.sla_minutes < 60
                              ? `${reg.sla_minutes}min`
                              : `${Math.floor(reg.sla_minutes / 60)}h${reg.sla_minutes % 60 > 0 ? ` ${reg.sla_minutes % 60}m` : ""}`}
                          </Badge>
                        ) : reg.status === "pendente" ? (
                          <span className="text-xs text-muted-foreground">Ã¢â‚¬â€</span>
                        ) : (
                          <span className="text-xs text-muted-foreground">Ã¢â‚¬â€</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedRegistration(reg)}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Details Dialog */}
      <Dialog open={!!selectedRegistration} onOpenChange={() => setSelectedRegistration(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selectedRegistration?.action_type === "cadastro" ? (
                <UserPlus className="h-5 w-5 text-blue-500" />
              ) : (
                <UserMinus className="h-5 w-5 text-destructive" />
              )}
              {selectedRegistration?.action_type === "cadastro" ? "Novo Cadastro" : "Cancelamento"}
            </DialogTitle>
          </DialogHeader>

          {selectedRegistration && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Status</span>
                <div className="flex items-center gap-2">
                  {getStatusIcon(selectedRegistration.status)}
                  {getStatusBadge(selectedRegistration.status)}
                </div>
              </div>

              {/* Import-specific view */}
              {selectedRegistration.registration_type === 'importacao' ? (
                <div className="space-y-4">
                  <div className="p-4 rounded-lg border bg-muted/30 flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <FileSpreadsheet className="h-8 w-8 text-primary shrink-0" />
                      <div className="min-w-0">
                        <p className="font-medium text-sm truncate">{selectedRegistration.file_name || 'Planilha importada'}</p>
                        <p className="text-xs text-muted-foreground">ImportaÃƒÂ§ÃƒÂ£o por planilha</p>
                      </div>
                    </div>
                    {selectedRegistration.file_url ? (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full gap-2"
                        onClick={async () => {
                          try {
                            const { data, error } = await supabase.storage
                              .from('spreadsheet-imports')
                              .createSignedUrl(selectedRegistration.file_url!, 300);
                            if (error) {
                              console.error('Signed URL error:', error);
                              toast.error('Erro ao gerar link: ' + error.message);
                              return;
                            }
                            if (data?.signedUrl) {
                              window.open(data.signedUrl, '_blank');
                            } else {
                              toast.error('NÃƒÂ£o foi possÃƒÂ­vel gerar o link de download');
                            }
                          } catch (err: any) {
                            console.error('Download error:', err);
                            toast.error('Erro ao baixar: ' + (err.message || 'erro desconhecido'));
                          }
                        }}
                      >
                        <Download className="h-4 w-4" />
                        Baixar planilha
                      </Button>
                    ) : (
                      <p className="text-xs text-muted-foreground italic">
                        Arquivo nÃƒÂ£o disponÃƒÂ­vel para download (upload anterior nÃƒÂ£o foi salvo)
                      </p>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Empresa</p>
                      <p className="font-medium">{selectedRegistration.company_name || "-"}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Criado em</p>
                      <p className="font-medium">
                        {format(new Date(selectedRegistration.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* Regular registration view */
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Nome</p>
                    <p className="font-medium">{selectedRegistration.full_name || "-"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">CPF</p>
                    <p className="font-medium">{selectedRegistration.cpf || "-"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Empresa</p>
                    <p className="font-medium">{selectedRegistration.company_name || "-"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Tipo</p>
                    <p className="font-medium capitalize">{selectedRegistration.holder_type || "-"}</p>
                  </div>
                  {selectedRegistration.holder_type === 'dependente' && selectedRegistration.holder_cpf && (
                    <div>
                      <p className="text-muted-foreground">CPF do Titular</p>
                      <p className="font-medium font-mono">{selectedRegistration.holder_cpf}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-muted-foreground">Celular</p>
                    <p className="font-medium">{selectedRegistration.cellphone || "-"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">E-mail</p>
                    <p className="font-medium">{selectedRegistration.email || "-"}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Data Nascimento</p>
                    <p className="font-medium">
                      {selectedRegistration.birth_date 
                        ? format(new Date(selectedRegistration.birth_date), "dd/MM/yyyy")
                        : "-"}
                    </p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Criado em</p>
                    <p className="font-medium">
                      {format(new Date(selectedRegistration.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })}
                    </p>
                  </div>
                  {selectedRegistration.mother_name && (
                    <div className="col-span-2">
                      <p className="text-muted-foreground">Nome da MÃƒÂ£e</p>
                      <p className="font-medium">{selectedRegistration.mother_name}</p>
                    </div>
                  )}
                  {(selectedRegistration.address || selectedRegistration.neighborhood || selectedRegistration.city || selectedRegistration.state || selectedRegistration.zip_code) && (
                    <div className="col-span-2 pt-2 border-t">
                      <p className="text-muted-foreground mb-1">EndereÃƒÂ§o</p>
                      <p className="font-medium">
                        {[
                          selectedRegistration.address,
                          selectedRegistration.neighborhood,
                          [selectedRegistration.city, selectedRegistration.state].filter(Boolean).join(' - '),
                          selectedRegistration.zip_code && `CEP: ${selectedRegistration.zip_code}`
                        ].filter(Boolean).join(', ')}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {selectedRegistration.selected_services && 
               Array.isArray(selectedRegistration.selected_services) &&
               selectedRegistration.selected_services.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground mb-2">ServiÃƒÂ§os</p>
                  <div className="flex flex-wrap gap-2">
                    {selectedRegistration.selected_services.map((service: string, idx: number) => (
                      <Badge key={idx} variant="secondary">{service}</Badge>
                    ))}
                  </div>
                </div>
              )}

              {selectedRegistration.rejection_reason && (
                <div className="p-3 bg-destructive/10 rounded-lg">
                  <p className="text-sm text-muted-foreground">Motivo da negaÃƒÂ§ÃƒÂ£o</p>
                  <p className="text-sm">{selectedRegistration.rejection_reason}</p>
                </div>
              )}

              {selectedRegistration.status === "pendente" && (
                <DialogFooter className="gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setRejectDialogOpen(true);
                    }}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Negar
                  </Button>
                  <Button
                    onClick={() => approveMutation.mutate(selectedRegistration.id)}
                    disabled={approveMutation.isPending}
                  >
                    <CheckCircle2 className="h-4 w-4 mr-2" />
                    Aprovar
                  </Button>
                </DialogFooter>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Negar Cadastro</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-muted-foreground mb-2">Motivo da negaÃƒÂ§ÃƒÂ£o</p>
              <Textarea
                placeholder="Informe o motivo..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (selectedRegistration) {
                  rejectMutation.mutate({
                    id: selectedRegistration.id,
                    reason: rejectionReason,
                  });
                }
              }}
              disabled={rejectMutation.isPending}
            >
              Confirmar NegaÃƒÂ§ÃƒÂ£o
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
