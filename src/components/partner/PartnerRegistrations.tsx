import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  ClipboardList, Search, CheckCircle2, XCircle, Clock,
  UserPlus, UserMinus, Eye
} from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

type Registration = {
  id: string;
  action_type: string;
  full_name: string | null;
  cpf: string | null;
  company_name: string | null;
  status: string;
  created_at: string;
  birth_date: string | null;
  cellphone: string | null;
  email: string | null;
  holder_type: string | null;
  selected_services: any;
  rejection_reason: string | null;
};

export function PartnerRegistrations({ userId, userIds }: { userId: string; userIds?: string[] }) {
  const effectiveIds = userIds || [userId];
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selected, setSelected] = useState<Registration | null>(null);

  const { data: registrations, isLoading } = useQuery({
    queryKey: ["partner-registrations", ...effectiveIds, statusFilter],
    queryFn: async () => {
      let query = supabase
        .from("vida_registrations")
        .select("*")
        .in("partner_user_id", effectiveIds)
        .order("created_at", { ascending: false });
      if (statusFilter !== "all") query = query.eq("status", statusFilter);
      const { data, error } = await query;
      if (error) throw error;
      return data as Registration[];
    },
  });

  const filtered = registrations?.filter((reg) => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      reg.full_name?.toLowerCase().includes(s) ||
      reg.cpf?.includes(search) ||
      reg.company_name?.toLowerCase().includes(s)
    );
  });

  const stats = {
    total: registrations?.length || 0,
    pendentes: registrations?.filter(r => r.status === "pendente").length || 0,
    aprovados: registrations?.filter(r => r.status === "aprovado").length || 0,
    negados: registrations?.filter(r => r.status === "negado").length || 0,
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "aprovado": return <Badge className="bg-blue-500/20 text-blue-700 border-blue-500/30">Aprovado</Badge>;
      case "negado": return <Badge variant="destructive">Negado</Badge>;
      default: return <Badge className="bg-yellow-500/20 text-yellow-700 border-yellow-500/30">Pendente</Badge>;
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold">Histórico de Cadastros</h2>
        <p className="text-sm text-muted-foreground">
          Todos os cadastros enviados pelas suas empresas clientes
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { label: "Total", value: stats.total, color: "" },
          { label: "Pendentes", value: stats.pendentes, color: "text-yellow-600" },
          { label: "Aprovados", value: stats.aprovados, color: "text-blue-600" },
          { label: "Negados", value: stats.negados, color: "text-destructive" },
        ].map(s => (
          <Card key={s.label}>
            <CardContent className="pt-4">
              <div className={`text-2xl font-bold ${s.color}`}>{s.value}</div>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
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
          <SelectTrigger className="w-full sm:w-[160px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="pendente">Pendentes</SelectItem>
            <SelectItem value="aprovado">Aprovados</SelectItem>
            <SelectItem value="negado">Negados</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="text-center py-12 text-muted-foreground">Carregando...</div>
      ) : !filtered?.length ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <ClipboardList className="h-12 w-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">Nenhum cadastro encontrado.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead>Nome</TableHead>
                <TableHead className="hidden md:table-cell">Empresa</TableHead>
                <TableHead className="hidden md:table-cell">Data</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Detalhes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((reg) => (
                <TableRow key={reg.id}>
                  <TableCell>
                    {reg.action_type === "cadastro"
                      ? <UserPlus className="h-4 w-4 text-blue-500" />
                      : <UserMinus className="h-4 w-4 text-destructive" />
                    }
                  </TableCell>
                  <TableCell>
                    <div>
                      <p className="font-medium">{reg.full_name || "-"}</p>
                      <p className="text-xs text-muted-foreground">{reg.cpf}</p>
                    </div>
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm">
                    {reg.company_name || "-"}
                  </TableCell>
                  <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                    {format(new Date(reg.created_at), "dd/MM/yy HH:mm", { locale: ptBR })}
                  </TableCell>
                  <TableCell>{getStatusBadge(reg.status)}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => setSelected(reg)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Detail Dialog */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {selected?.action_type === "cadastro"
                ? <UserPlus className="h-5 w-5 text-blue-500" />
                : <UserMinus className="h-5 w-5 text-destructive" />
              }
              {selected?.action_type === "cadastro" ? "Cadastro" : "Cancelamento"}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Status</span>
                {getStatusBadge(selected.status)}
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  { label: "Nome", value: selected.full_name },
                  { label: "CPF", value: selected.cpf },
                  { label: "Empresa", value: selected.company_name },
                  { label: "Tipo", value: selected.holder_type },
                  { label: "Celular", value: selected.cellphone },
                  { label: "E-mail", value: selected.email },
                  {
                    label: "Nascimento",
                    value: selected.birth_date
                      ? format(new Date(selected.birth_date), "dd/MM/yyyy")
                      : null
                  },
                  {
                    label: "Enviado em",
                    value: format(new Date(selected.created_at), "dd/MM/yyyy HH:mm", { locale: ptBR })
                  },
                ].map(({ label, value }) => (
                  <div key={label}>
                    <p className="text-muted-foreground">{label}</p>
                    <p className="font-medium">{value || "-"}</p>
                  </div>
                ))}
              </div>
              {selected.rejection_reason && (
                <div className="p-3 bg-destructive/10 rounded-lg text-sm">
                  <p className="text-muted-foreground mb-1">Motivo da negação</p>
                  <p>{selected.rejection_reason}</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
