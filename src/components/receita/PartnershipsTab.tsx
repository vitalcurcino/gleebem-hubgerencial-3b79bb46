import { useEffect, useState, useMemo, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Building2, Percent, CheckCircle2, XCircle, AlertTriangle, Search, FileDown } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PartnersManager } from "./PartnersManager";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from "recharts";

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

  // Chart data for commissions by partner
  const chartData = useMemo(() => {
    const COLORS = ["#22c55e", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4", "#ec4899", "#84cc16"];
    
    return partners
      .map((partner, index) => {
        const partnerData = groupedByPartner[partner.id] || [];
        const totalCommission = partnerData.reduce((sum, item) => sum + item.commissionValue, 0);
        const clientCount = partnerData.length;
        
        return {
          name: partner.name.length > 15 ? partner.name.substring(0, 15) + "..." : partner.name,
          fullName: partner.name,
          comissao: totalCommission,
          empresas: clientCount,
          color: COLORS[index % COLORS.length],
        };
      })
      .filter(p => p.comissao > 0)
      .sort((a, b) => b.comissao - a.comissao);
  }, [partners, groupedByPartner]);

  const reportRef = useRef<HTMLDivElement>(null);

  const handleExportPDF = () => {
    const printContent = reportRef.current;
    if (!printContent) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const monthLabel = selectedMonth ? formatMonthLabel(selectedMonth) : "Todos os meses";

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Relatório de Parcerias - ${monthLabel}</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; padding: 20px; color: #1a1a1a; }
            h1 { font-size: 24px; margin-bottom: 8px; }
            h2 { font-size: 18px; margin-top: 24px; margin-bottom: 12px; color: #374151; }
            .subtitle { color: #6b7280; margin-bottom: 24px; }
            .summary { display: flex; gap: 24px; margin-bottom: 24px; flex-wrap: wrap; }
            .summary-item { background: #f3f4f6; padding: 16px; border-radius: 8px; min-width: 150px; }
            .summary-label { font-size: 12px; color: #6b7280; }
            .summary-value { font-size: 20px; font-weight: bold; }
            table { width: 100%; border-collapse: collapse; margin-top: 12px; }
            th, td { padding: 8px 12px; text-align: left; border-bottom: 1px solid #e5e7eb; }
            th { background: #f9fafb; font-weight: 600; font-size: 12px; text-transform: uppercase; }
            .partner-section { margin-bottom: 32px; page-break-inside: avoid; }
            .partner-header { background: #f3f4f6; padding: 12px; border-radius: 8px; margin-bottom: 8px; }
            .partner-name { font-weight: 600; font-size: 16px; }
            .partner-stats { font-size: 12px; color: #6b7280; }
            .status-paid { color: #22c55e; }
            .status-unpaid { color: #ef4444; }
            .status-partial { color: #f59e0b; }
            .text-right { text-align: right; }
            @media print { body { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
          </style>
        </head>
        <body>
          <h1>Relatório de Parcerias</h1>
          <p class="subtitle">${monthLabel} • Gerado em ${new Date().toLocaleDateString("pt-BR")}</p>
          
          <div class="summary">
            <div class="summary-item">
              <div class="summary-label">Parceiros</div>
              <div class="summary-value">${summaryStats.totalPartners}</div>
            </div>
            <div class="summary-item">
              <div class="summary-label">Empresas</div>
              <div class="summary-value">${summaryStats.totalClients}</div>
            </div>
            <div class="summary-item">
              <div class="summary-label">Pagos</div>
              <div class="summary-value" style="color: #22c55e">${summaryStats.paidClients}</div>
            </div>
            <div class="summary-item">
              <div class="summary-label">Comissão Total</div>
              <div class="summary-value">${formatCurrency(summaryStats.totalCommissionValue)}</div>
            </div>
          </div>

          ${partners.filter(p => groupedByPartner[p.id]?.length > 0).map(partner => {
            const partnerData = groupedByPartner[partner.id] || [];
            const totalCommission = partnerData.reduce((sum, item) => sum + item.commissionValue, 0);
            const paidCount = partnerData.filter(item => item.paymentStatus.status === "paid").length;
            
            return `
              <div class="partner-section">
                <div class="partner-header">
                  <div class="partner-name">${partner.name}</div>
                  <div class="partner-stats">${partnerData.length} empresa(s) • ${paidCount}/${partnerData.length} pagos • Comissão: ${formatCurrency(totalCommission)}</div>
                </div>
                <table>
                  <thead>
                    <tr>
                      <th>Empresa</th>
                      <th>Comissão %</th>
                      <th>Status</th>
                      <th class="text-right">Faturamento</th>
                      <th class="text-right">Valor Comissão</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${partnerData.map(item => `
                      <tr>
                        <td>${item.cliente_nome}</td>
                        <td>${item.commission_percentage}%</td>
                        <td class="${
                          item.paymentStatus.status === "paid" ? "status-paid" : 
                          item.paymentStatus.status === "unpaid" ? "status-unpaid" : 
                          item.paymentStatus.status === "partial" ? "status-partial" : ""
                        }">${
                          item.paymentStatus.status === "paid" ? "Pago" :
                          item.paymentStatus.status === "unpaid" ? "Não Pago" :
                          item.paymentStatus.status === "partial" ? "Parcial" : "Sem dados"
                        }</td>
                        <td class="text-right">${item.paymentStatus.total > 0 ? formatCurrency(item.paymentStatus.total) : "-"}</td>
                        <td class="text-right">${item.commissionValue > 0 ? formatCurrency(item.commissionValue) : "-"}</td>
                      </tr>
                    `).join("")}
                  </tbody>
                </table>
              </div>
            `;
          }).join("")}
        </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6" ref={reportRef}>
      {/* Header with Manager Button */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h2 className="text-lg font-semibold text-foreground">Gestão de Parcerias</h2>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportPDF} className="gap-2">
            <FileDown className="h-4 w-4" />
            Exportar PDF
          </Button>
          <PartnersManager onUpdate={loadData} />
        </div>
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

      {/* Chart - Commissions by Partner */}
      {chartData.length > 0 && (
        <Card className="border-border/50 bg-card/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Comissões por Parceiro</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} layout="vertical" margin={{ left: 20, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="hsl(var(--border))" />
                  <XAxis 
                    type="number" 
                    tickFormatter={(value) => formatCurrency(value)} 
                    tick={{ fontSize: 11, fill: "hsl(var(--muted-foreground))" }}
                    axisLine={{ stroke: "hsl(var(--border))" }}
                  />
                  <YAxis 
                    type="category" 
                    dataKey="name" 
                    width={120} 
                    tick={{ fontSize: 12, fill: "hsl(var(--foreground))" }}
                    axisLine={{ stroke: "hsl(var(--border))" }}
                  />
                  <Tooltip
                    formatter={(value: number) => [formatCurrency(value), "Comissão"]}
                    labelFormatter={(label, payload) => payload?.[0]?.payload?.fullName || label}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      color: "hsl(var(--foreground))",
                    }}
                  />
                  <Bar dataKey="comissao" radius={[0, 4, 4, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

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
