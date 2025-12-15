import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Building2, Percent, CheckCircle2, XCircle, AlertTriangle, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PartnersManager } from "./PartnersManager";

interface Partner {
  id: string;
  name: string;
  notes: string | null;
  is_active: boolean;
}

interface Commission {
  id: string;
  partner_id: string;
  cliente_nome: string;
  commission_percentage: number;
  notes: string | null;
}

interface RevenueClient {
  cliente_nome: string;
  valor_total: number;
  valor_pago: number;
  valor_nao_pago: number;
}

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(value);
};

export function PartnershipsTab() {
  const [loading, setLoading] = useState(true);
  const [partners, setPartners] = useState<Partner[]>([]);
  const [commissions, setCommissions] = useState<Commission[]>([]);
  const [revenueData, setRevenueData] = useState<RevenueClient[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [months, setMonths] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterPartner, setFilterPartner] = useState<string>("all");

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (selectedMonth) {
      loadRevenueData(selectedMonth);
    }
  }, [selectedMonth]);

  const loadData = async () => {
    setLoading(true);
    try {
      // Load partners
      const { data: partnersData } = await supabase
        .from("margin_partners")
        .select("*")
        .eq("is_active", true)
        .order("name");

      setPartners(partnersData || []);

      // Load commissions
      const { data: commissionsData } = await supabase
        .from("margin_partner_commissions")
        .select("*");

      setCommissions(commissionsData || []);

      // Load months
      const { data: monthsData } = await supabase
        .from("revenue_by_client")
        .select("mes_referencia")
        .order("mes_referencia", { ascending: false });

      const uniqueMonths = [...new Set((monthsData || []).map(m => m.mes_referencia))];
      setMonths(uniqueMonths);
      
      if (uniqueMonths.length > 0) {
        setSelectedMonth(uniqueMonths[0]);
      }
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadRevenueData = async (month: string) => {
    try {
      const { data } = await supabase
        .from("revenue_by_client")
        .select("cliente_nome, valor_total, valor_pago, valor_nao_pago")
        .eq("mes_referencia", month);

      setRevenueData(data || []);
    } catch (error) {
      console.error("Error loading revenue data:", error);
    }
  };

  const formatMonthLabel = (month: string) => {
    const [year, m] = month.split("-");
    const monthNames = [
      "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
      "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
    ];
    return `${monthNames[parseInt(m) - 1]} ${year}`;
  };

  // Get payment status for a client
  const getPaymentStatus = (clientName: string) => {
    const client = revenueData.find(r => 
      r.cliente_nome.toLowerCase() === clientName.toLowerCase()
    );
    
    if (!client) return { status: "not_found", paid: 0, pending: 0, total: 0 };
    
    const paid = client.valor_pago || 0;
    const pending = client.valor_nao_pago || 0;
    const total = client.valor_total || 0;
    
    if (pending === 0 && paid > 0) return { status: "paid", paid, pending, total };
    if (paid === 0 && pending > 0) return { status: "unpaid", paid, pending, total };
    if (paid > 0 && pending > 0) return { status: "partial", paid, pending, total };
    
    return { status: "no_data", paid, pending, total };
  };

  // Create enriched data combining partners, commissions, and payment status
  const enrichedData = useMemo(() => {
    const data: Array<{
      partner: Partner;
      cliente_nome: string;
      commission_percentage: number;
      commission_notes: string | null;
      paymentStatus: ReturnType<typeof getPaymentStatus>;
      commissionValue: number;
    }> = [];

    commissions.forEach(commission => {
      const partner = partners.find(p => p.id === commission.partner_id);
      if (!partner) return;

      const paymentStatus = getPaymentStatus(commission.cliente_nome);
      const commissionValue = (paymentStatus.paid * commission.commission_percentage) / 100;

      data.push({
        partner,
        cliente_nome: commission.cliente_nome,
        commission_percentage: commission.commission_percentage,
        commission_notes: commission.notes,
        paymentStatus,
        commissionValue,
      });
    });

    return data;
  }, [partners, commissions, revenueData]);

  // Filter data based on search and partner filter
  const filteredData = useMemo(() => {
    return enrichedData.filter(item => {
      const matchesSearch = searchQuery === "" || 
        item.cliente_nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.partner.name.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesPartner = filterPartner === "all" || item.partner.id === filterPartner;
      
      return matchesSearch && matchesPartner;
    });
  }, [enrichedData, searchQuery, filterPartner]);

  // Summary stats
  const summaryStats = useMemo(() => {
    const totalPartners = partners.length;
    const totalClients = new Set(commissions.map(c => c.cliente_nome)).size;
    const totalCommissionValue = filteredData.reduce((sum, item) => sum + item.commissionValue, 0);
    const paidClients = filteredData.filter(item => item.paymentStatus.status === "paid").length;
    const unpaidClients = filteredData.filter(item => 
      item.paymentStatus.status === "unpaid" || item.paymentStatus.status === "partial"
    ).length;

    return { totalPartners, totalClients, totalCommissionValue, paidClients, unpaidClients };
  }, [partners, commissions, filteredData]);

  // Group by partner for accordion view
  const groupedByPartner = useMemo(() => {
    const groups: Record<string, typeof filteredData> = {};
    
    filteredData.forEach(item => {
      if (!groups[item.partner.id]) {
        groups[item.partner.id] = [];
      }
      groups[item.partner.id].push(item);
    });

    return groups;
  }, [filteredData]);

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header with Manager Button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-lg font-semibold text-foreground">Gestão de Parcerias</h2>
        <PartnersManager onUpdate={loadData} />
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <Card className="border-border/50 bg-card/50">
          <CardContent className="p-3 md:p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-primary/10">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Parceiros</p>
                <p className="text-xl font-bold text-foreground">{summaryStats.totalPartners}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-card/50">
          <CardContent className="p-3 md:p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-500/10">
                <Building2 className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Empresas</p>
                <p className="text-xl font-bold text-foreground">{summaryStats.totalClients}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-card/50">
          <CardContent className="p-3 md:p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-success/10">
                <CheckCircle2 className="h-5 w-5 text-success" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pagos</p>
                <p className="text-xl font-bold text-success">{summaryStats.paidClients}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/50 bg-card/50">
          <CardContent className="p-3 md:p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-500/10">
                <Percent className="h-5 w-5 text-amber-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Comissão Total</p>
                <p className="text-lg font-bold text-foreground truncate">{formatCurrency(summaryStats.totalCommissionValue)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar parceiro ou empresa..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        
        <Select value={filterPartner} onValueChange={setFilterPartner}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Filtrar por parceiro" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos os parceiros</SelectItem>
            {partners.map(p => (
              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Mês de referência" />
          </SelectTrigger>
          <SelectContent>
            {months.map(m => (
              <SelectItem key={m} value={m}>{formatMonthLabel(m)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Partners Accordion */}
      {Object.keys(groupedByPartner).length === 0 ? (
        <Card className="border-border/50 bg-card/50">
          <CardContent className="p-8 text-center">
            <Users className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-medium text-foreground mb-2">Nenhuma parceria cadastrada</h3>
            <p className="text-muted-foreground">
              Use o botão "Gerenciar Parceiros" para adicionar intermediadores e suas comissões.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Accordion type="multiple" className="space-y-3">
          {partners.filter(p => groupedByPartner[p.id]?.length > 0).map(partner => {
            const partnerData = groupedByPartner[partner.id] || [];
            const totalCommission = partnerData.reduce((sum, item) => sum + item.commissionValue, 0);
            const paidCount = partnerData.filter(item => item.paymentStatus.status === "paid").length;

            return (
              <AccordionItem key={partner.id} value={partner.id} className="border border-border/50 rounded-lg bg-card/50 px-4">
                <AccordionTrigger className="hover:no-underline py-4">
                  <div className="flex items-center justify-between w-full pr-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-lg bg-primary/10">
                        <Users className="h-4 w-4 text-primary" />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-foreground">{partner.name}</p>
                        <p className="text-xs text-muted-foreground">{partnerData.length} empresa(s)</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      <Badge variant="outline" className="bg-success/10 text-success border-success/30">
                        {paidCount}/{partnerData.length} pagos
                      </Badge>
                      <span className="font-semibold text-foreground">{formatCurrency(totalCommission)}</span>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="overflow-x-auto -mx-4 px-4 pb-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Empresa</TableHead>
                          <TableHead className="text-center">Comissão</TableHead>
                          <TableHead className="text-center">Status Pgto</TableHead>
                          <TableHead className="text-right">Faturamento</TableHead>
                          <TableHead className="text-right">Valor Comissão</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {partnerData.map((item, idx) => (
                          <TableRow key={idx}>
                            <TableCell className="font-medium">{item.cliente_nome}</TableCell>
                            <TableCell className="text-center">
                              <Badge variant="secondary">{item.commission_percentage}%</Badge>
                            </TableCell>
                            <TableCell className="text-center">
                              {item.paymentStatus.status === "paid" && (
                                <Badge className="bg-success/10 text-success border-success/30">
                                  <CheckCircle2 className="h-3 w-3 mr-1" />
                                  Pago
                                </Badge>
                              )}
                              {item.paymentStatus.status === "unpaid" && (
                                <Badge className="bg-destructive/10 text-destructive border-destructive/30">
                                  <XCircle className="h-3 w-3 mr-1" />
                                  Não Pago
                                </Badge>
                              )}
                              {item.paymentStatus.status === "partial" && (
                                <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/30">
                                  <AlertTriangle className="h-3 w-3 mr-1" />
                                  Parcial
                                </Badge>
                              )}
                              {(item.paymentStatus.status === "not_found" || item.paymentStatus.status === "no_data") && (
                                <Badge variant="outline" className="text-muted-foreground">
                                  Sem dados
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              {item.paymentStatus.total > 0 ? formatCurrency(item.paymentStatus.total) : "-"}
                            </TableCell>
                            <TableCell className="text-right font-semibold text-success">
                              {item.commissionValue > 0 ? formatCurrency(item.commissionValue) : "-"}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      )}
    </div>
  );
}
