import { useState, useEffect } from "react";
import { supabase } from "../../integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { Checkbox } from "../ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../ui/alert-dialog";
import { useToast } from "../../hooks/use-toast";
import { Upload, BarChart3, Phone, MessageCircle, History, Search, Users, CheckCircle, Calendar, TrendingUp, Trash2, Target } from "lucide-react";
import { ImportProspectsDialog } from "./ImportProspectsDialog";
import { CallLogDialog } from "./CallLogDialog";
import { ProspectCallHistory } from "./ProspectCallHistory";
import { ProspectingDashboard } from "./ProspectingDashboard";
import { ProspectingFocusMode } from "./ProspectingFocusMode";
interface Prospect {
  id: string;
  empresa: string;
  segmento: string | null;
  endereco: string | null;
  telefone: string | null;
  avaliacao: number | null;
  n_avaliacoes: number | null;
  status: string;
  contato_nome: string | null;
  contato_dia: string | null;
  contato_horario: string | null;
  observacao: string | null;
  created_at: string;
  batch_id: string | null;
}

interface CallLog {
  id: string;
  prospect_id: string;
  sdr_id: string;
  sdr_name: string | null;
  called_at: string;
  status: string;
  duration_seconds: number | null;
  outcome: string | null;
  notes: string | null;
  callback_date: string | null;
}

export function OutboundProspecting() {
  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [callLogs, setCallLogs] = useState<Record<string, CallLog[]>>({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [segmentoFilter, setSegmentoFilter] = useState("all");
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [showDashboard, setShowDashboard] = useState(false);
  const [showFocusMode, setShowFocusMode] = useState(false);
  const [selectedProspect, setSelectedProspect] = useState<Prospect | null>(null);
  const [showCallLogDialog, setShowCallLogDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  
  // Selection and deletion states
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<"single" | "bulk">("single");
  const [prospectToDelete, setProspectToDelete] = useState<Prospect | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const { toast } = useToast();

  // Metrics
  const [metrics, setMetrics] = useState({
    total: 0,
    atenderam: 0,
    reunioes: 0,
    conversao: 0
  });

  const fetchProspects = async () => {
    try {
      const { data, error } = await supabase
        .from("outbound_prospects")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setProspects(data || []);
    } catch (error) {
      console.error("Erro ao buscar prospects:", error);
      toast({
        title: "Erro",
        description: "NÃƒÂ£o foi possÃƒÂ­vel carregar os prospects.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchCallLogs = async () => {
    try {
      const { data, error } = await supabase
        .from("outbound_call_logs")
        .select("*")
        .order("called_at", { ascending: false });

      if (error) throw error;
      
      // Group by prospect_id
      const grouped: Record<string, CallLog[]> = {};
      (data || []).forEach(log => {
        if (!grouped[log.prospect_id]) {
          grouped[log.prospect_id] = [];
        }
        grouped[log.prospect_id].push(log);
      });
      setCallLogs(grouped);
      
      // Calculate metrics
      const atenderam = new Set(
        (data || []).filter(l => l.status === "atendeu").map(l => l.prospect_id)
      ).size;
      const reunioes = (data || []).filter(l => l.outcome === "agendou_reuniao").length;
      
      setMetrics({
        total: prospects.length,
        atenderam,
        reunioes,
        conversao: prospects.length > 0 ? (reunioes / prospects.length) * 100 : 0
      });
    } catch (error) {
      console.error("Erro ao buscar logs:", error);
    }
  };

  useEffect(() => {
    fetchProspects();
  }, []);

  useEffect(() => {
    if (prospects.length > 0) {
      fetchCallLogs();
    }
  }, [prospects]);

  const getStatusBadge = (prospect: Prospect) => {
    const logs = callLogs[prospect.id] || [];
    const hasAnswered = logs.some(l => l.status === "atendeu");
    const hasMeeting = logs.some(l => l.outcome === "agendou_reuniao");
    const hasCallback = logs.some(l => l.outcome === "callback" && l.callback_date);
    
    if (hasMeeting) {
      return <Badge className="bg-blue-500">Ã°Å¸â€œâ€¦ ReuniÃƒÂ£o Agendada</Badge>;
    }
    if (hasCallback) {
      const callbackLog = logs.find(l => l.outcome === "callback" && l.callback_date);
      const date = callbackLog?.callback_date ? new Date(callbackLog.callback_date).toLocaleDateString("pt-BR") : "";
      return <Badge className="bg-orange-500">Ã°Å¸â€â€ž Callback {date}</Badge>;
    }
    if (hasAnswered) {
      return <Badge className="bg-blue-500">Ã¢Å“â€¦ Atendeu</Badge>;
    }
    if (logs.length > 0) {
      return <Badge className="bg-yellow-500">Ã°Å¸â€œÅ¾ Contatado</Badge>;
    }
    return <Badge variant="outline">Ã¢Å¡Âª NÃƒÂ£o Contatado</Badge>;
  };

  const getSegmentos = () => {
    const segmentos = new Set(prospects.map(p => p.segmento).filter(Boolean));
    return Array.from(segmentos);
  };

  const filteredProspects = prospects.filter(prospect => {
    const matchesSearch = prospect.empresa.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          prospect.telefone?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const logs = callLogs[prospect.id] || [];
    const hasAnswered = logs.some(l => l.status === "atendeu");
    const hasMeeting = logs.some(l => l.outcome === "agendou_reuniao");
    
    let matchesStatus = true;
    if (statusFilter === "nao_contatado") matchesStatus = logs.length === 0;
    else if (statusFilter === "contatado") matchesStatus = logs.length > 0;
    else if (statusFilter === "atendeu") matchesStatus = hasAnswered;
    else if (statusFilter === "reuniao") matchesStatus = hasMeeting;
    
    const matchesSegmento = segmentoFilter === "all" || prospect.segmento === segmentoFilter;
    
    return matchesSearch && matchesStatus && matchesSegmento;
  });

  const openWhatsApp = (telefone: string | null) => {
    if (!telefone) return;
    const cleanPhone = telefone.replace(/\D/g, "");
    const formattedPhone = cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`;
    window.open(`https://wa.me/+${formattedPhone}?text=Ol%C3%A1`, "_blank");
  };

  // Selection handlers
  const toggleSelectAll = () => {
    if (selectedIds.size === filteredProspects.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredProspects.map(p => p.id)));
    }
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const handleDeleteSingle = (prospect: Prospect) => {
    setProspectToDelete(prospect);
    setDeleteTarget("single");
    setShowDeleteDialog(true);
  };

  const handleDeleteBulk = () => {
    setDeleteTarget("bulk");
    setShowDeleteDialog(true);
  };

  const confirmDelete = async () => {
    setIsDeleting(true);
    try {
      const idsToDelete = deleteTarget === "single" && prospectToDelete 
        ? [prospectToDelete.id] 
        : Array.from(selectedIds);

      // Delete in batches to avoid URL length limits
      const BATCH_SIZE = 50;
      for (let i = 0; i < idsToDelete.length; i += BATCH_SIZE) {
        const batch = idsToDelete.slice(i, i + BATCH_SIZE);
        
        // First delete related call logs
        const { error: logsError } = await supabase
          .from("outbound_call_logs")
          .delete()
          .in("prospect_id", batch);

        if (logsError) throw logsError;

        // Then delete prospects
        const { error: prospectsError } = await supabase
          .from("outbound_prospects")
          .delete()
          .in("id", batch);

        if (prospectsError) throw prospectsError;
      }

      toast({
        title: "Sucesso!",
        description: `${idsToDelete.length} lead(s) excluÃƒÂ­do(s) com sucesso.`
      });

      setSelectedIds(new Set());
      fetchProspects();
    } catch (error: any) {
      console.error("Erro ao excluir:", error);
      toast({
        title: "Erro",
        description: error.message || "NÃƒÂ£o foi possÃƒÂ­vel excluir os leads.",
        variant: "destructive"
      });
    } finally {
      setIsDeleting(false);
      setShowDeleteDialog(false);
      setProspectToDelete(null);
    }
  };

  if (showFocusMode) {
    return (
      <ProspectingFocusMode 
        onClose={() => setShowFocusMode(false)}
        onSessionEnd={() => {
          fetchProspects();
          fetchCallLogs();
        }}
      />
    );
  }

  if (showDashboard) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => setShowDashboard(false)}>
          Ã¢â€ Â Voltar para Lista
        </Button>
        <ProspectingDashboard />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* MÃƒÂ©tricas RÃƒÂ¡pidas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-primary/10">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold">{prospects.length}</p>
              <p className="text-sm text-muted-foreground">Leads</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <CheckCircle className="h-5 w-5 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{metrics.atenderam}</p>
              <p className="text-sm text-muted-foreground">Atenderam</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-500/10">
              <Calendar className="h-5 w-5 text-blue-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{metrics.reunioes}</p>
              <p className="text-sm text-muted-foreground">ReuniÃƒÂµes</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-500/10">
              <TrendingUp className="h-5 w-5 text-purple-500" />
            </div>
            <div>
              <p className="text-2xl font-bold">{metrics.conversao.toFixed(1)}%</p>
              <p className="text-sm text-muted-foreground">ConversÃƒÂ£o</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* AÃƒÂ§ÃƒÂµes */}
      <div className="flex flex-wrap gap-2">
        <Button 
          onClick={() => setShowFocusMode(true)} 
          className="bg-gradient-to-r from-primary to-primary/80"
          disabled={prospects.length === 0}
        >
          <Target className="h-4 w-4 mr-2" />
          Iniciar Bloco de ProspecÃƒÂ§ÃƒÂ£o
        </Button>
        <Button variant="outline" onClick={() => setShowImportDialog(true)}>
          <Upload className="h-4 w-4 mr-2" />
          Importar Planilha
        </Button>
        <Button variant="outline" onClick={() => setShowDashboard(true)}>
          <BarChart3 className="h-4 w-4 mr-2" />
          Dashboard
        </Button>
        {selectedIds.size > 0 && (
          <Button variant="destructive" onClick={handleDeleteBulk}>
            <Trash2 className="h-4 w-4 mr-2" />
            Excluir {selectedIds.size} Selecionado(s)
          </Button>
        )}
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar empresa ou telefone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Status</SelectItem>
                <SelectItem value="nao_contatado">NÃƒÂ£o Contatado</SelectItem>
                <SelectItem value="contatado">Contatado</SelectItem>
                <SelectItem value="atendeu">Atendeu</SelectItem>
                <SelectItem value="reuniao">ReuniÃƒÂ£o Agendada</SelectItem>
              </SelectContent>
            </Select>
            <Select value={segmentoFilter} onValueChange={setSegmentoFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Segmento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os Segmentos</SelectItem>
                {getSegmentos().map(seg => (
                  <SelectItem key={seg} value={seg!}>{seg}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Lista de Prospects */}
      <div className="space-y-3">
        {!loading && filteredProspects.length > 0 && (
          <div className="flex items-center gap-3 px-2">
            <Checkbox
              checked={selectedIds.size === filteredProspects.length && filteredProspects.length > 0}
              onCheckedChange={toggleSelectAll}
            />
            <span className="text-sm text-muted-foreground">
              Selecionar todos ({filteredProspects.length})
            </span>
          </div>
        )}
        
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredProspects.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-muted-foreground">
                {prospects.length === 0 
                  ? "Nenhum prospect importado ainda. Clique em 'Importar Planilha' para comeÃƒÂ§ar."
                  : "Nenhum prospect encontrado com os filtros aplicados."}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredProspects.map(prospect => (
            <Card key={prospect.id} className={`hover:shadow-md transition-shadow ${selectedIds.has(prospect.id) ? 'ring-2 ring-primary' : ''}`}>
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1">
                    <Checkbox
                      checked={selectedIds.has(prospect.id)}
                      onCheckedChange={() => toggleSelect(prospect.id)}
                      className="mt-1"
                    />
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-lg">{prospect.empresa}</h3>
                        {getStatusBadge(prospect)}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                        {prospect.segmento && (
                          <span>{prospect.segmento}</span>
                        )}
                        {prospect.telefone && (
                          <span>Ã°Å¸â€œÅ¾ {prospect.telefone}</span>
                        )}
                        {prospect.avaliacao && (
                          <span>Ã¢Â­Â {prospect.avaliacao}</span>
                        )}
                        {prospect.contato_nome && (
                          <span>Ã°Å¸â€˜Â¤ {prospect.contato_nome}</span>
                        )}
                      </div>
                      {prospect.endereco && (
                        <p className="text-sm text-muted-foreground mt-1 truncate">
                          Ã°Å¸â€œÂ {prospect.endereco}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button 
                      size="sm" 
                      onClick={() => {
                        setSelectedProspect(prospect);
                        setShowCallLogDialog(true);
                      }}
                    >
                      <Phone className="h-4 w-4 mr-1" />
                      Registrar LigaÃƒÂ§ÃƒÂ£o
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => openWhatsApp(prospect.telefone)}
                      disabled={!prospect.telefone}
                    >
                      <MessageCircle className="h-4 w-4 mr-1" />
                      WhatsApp
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost"
                      onClick={() => {
                        setSelectedProspect(prospect);
                        setShowHistoryDialog(true);
                      }}
                    >
                      <History className="h-4 w-4 mr-1" />
                      HistÃƒÂ³rico
                    </Button>
                    <Button 
                      size="sm" 
                      variant="ghost"
                      className="text-destructive hover:text-destructive"
                      onClick={() => handleDeleteSingle(prospect)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Dialogs */}
      <ImportProspectsDialog 
        open={showImportDialog} 
        onOpenChange={setShowImportDialog}
        onSuccess={() => {
          fetchProspects();
          setShowImportDialog(false);
        }}
      />

      {selectedProspect && (
        <>
          <CallLogDialog
            open={showCallLogDialog}
            onOpenChange={setShowCallLogDialog}
            prospect={selectedProspect}
            onSuccess={() => {
              fetchProspects();
              fetchCallLogs();
              setShowCallLogDialog(false);
            }}
          />
          <ProspectCallHistory
            open={showHistoryDialog}
            onOpenChange={setShowHistoryDialog}
            prospect={selectedProspect}
            logs={callLogs[selectedProspect.id] || []}
          />
        </>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar ExclusÃƒÂ£o</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget === "single" && prospectToDelete 
                ? `Tem certeza que deseja excluir o lead "${prospectToDelete.empresa}"? Esta aÃƒÂ§ÃƒÂ£o nÃƒÂ£o pode ser desfeita.`
                : `Tem certeza que deseja excluir ${selectedIds.size} lead(s)? Esta aÃƒÂ§ÃƒÂ£o nÃƒÂ£o pode ser desfeita.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
            <AlertDialogAction 
              onClick={confirmDelete} 
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "Excluindo..." : "Excluir"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
