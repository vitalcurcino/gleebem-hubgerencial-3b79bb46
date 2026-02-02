import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { Upload, BarChart3, Phone, MessageCircle, History, Search, Users, CheckCircle, Calendar, TrendingUp } from "lucide-react";
import { ImportProspectsDialog } from "./ImportProspectsDialog";
import { CallLogDialog } from "./CallLogDialog";
import { ProspectCallHistory } from "./ProspectCallHistory";
import { ProspectingDashboard } from "./ProspectingDashboard";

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
  const [selectedProspect, setSelectedProspect] = useState<Prospect | null>(null);
  const [showCallLogDialog, setShowCallLogDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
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
        description: "Não foi possível carregar os prospects.",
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
      return <Badge className="bg-green-500">📅 Reunião Agendada</Badge>;
    }
    if (hasCallback) {
      const callbackLog = logs.find(l => l.outcome === "callback" && l.callback_date);
      const date = callbackLog?.callback_date ? new Date(callbackLog.callback_date).toLocaleDateString("pt-BR") : "";
      return <Badge className="bg-orange-500">🔄 Callback {date}</Badge>;
    }
    if (hasAnswered) {
      return <Badge className="bg-blue-500">✅ Atendeu</Badge>;
    }
    if (logs.length > 0) {
      return <Badge className="bg-yellow-500">📞 Contatado</Badge>;
    }
    return <Badge variant="outline">⚪ Não Contatado</Badge>;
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

  if (showDashboard) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => setShowDashboard(false)}>
          ← Voltar para Lista
        </Button>
        <ProspectingDashboard />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Métricas Rápidas */}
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
            <div className="p-2 rounded-lg bg-green-500/10">
              <CheckCircle className="h-5 w-5 text-green-500" />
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
              <p className="text-sm text-muted-foreground">Reuniões</p>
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
              <p className="text-sm text-muted-foreground">Conversão</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Ações */}
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setShowImportDialog(true)}>
          <Upload className="h-4 w-4 mr-2" />
          Importar Planilha
        </Button>
        <Button variant="outline" onClick={() => setShowDashboard(true)}>
          <BarChart3 className="h-4 w-4 mr-2" />
          Dashboard
        </Button>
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
                <SelectItem value="nao_contatado">Não Contatado</SelectItem>
                <SelectItem value="contatado">Contatado</SelectItem>
                <SelectItem value="atendeu">Atendeu</SelectItem>
                <SelectItem value="reuniao">Reunião Agendada</SelectItem>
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
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : filteredProspects.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <p className="text-muted-foreground">
                {prospects.length === 0 
                  ? "Nenhum prospect importado ainda. Clique em 'Importar Planilha' para começar."
                  : "Nenhum prospect encontrado com os filtros aplicados."}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredProspects.map(prospect => (
            <Card key={prospect.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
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
                        <span>📞 {prospect.telefone}</span>
                      )}
                      {prospect.avaliacao && (
                        <span>⭐ {prospect.avaliacao}</span>
                      )}
                      {prospect.contato_nome && (
                        <span>👤 {prospect.contato_nome}</span>
                      )}
                    </div>
                    {prospect.endereco && (
                      <p className="text-sm text-muted-foreground mt-1 truncate">
                        📍 {prospect.endereco}
                      </p>
                    )}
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
                      Registrar Ligação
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
                      Histórico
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
    </div>
  );
}
