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

  // Beautiful PDF styling
  const getPDFStyles = () => `
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { 
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; 
      color: #1a1a2e; 
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      min-height: 100vh;
      padding: 40px;
    }
    .container {
      background: white;
      border-radius: 24px;
      box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);
      overflow: hidden;
      max-width: 900px;
      margin: 0 auto;
    }
    .header {
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      padding: 48px 40px;
      position: relative;
      overflow: hidden;
    }
    .header::before {
      content: '';
      position: absolute;
      top: -50%;
      right: -20%;
      width: 300px;
      height: 300px;
      background: rgba(255,255,255,0.1);
      border-radius: 50%;
    }
    .header::after {
      content: '';
      position: absolute;
      bottom: -30%;
      left: -10%;
      width: 200px;
      height: 200px;
      background: rgba(255,255,255,0.05);
      border-radius: 50%;
    }
    .logo { font-size: 14px; font-weight: 600; letter-spacing: 2px; opacity: 0.9; margin-bottom: 16px; }
    h1 { font-size: 32px; font-weight: 700; margin-bottom: 8px; position: relative; z-index: 1; }
    .partner-badge { 
      display: inline-block;
      background: rgba(255,255,255,0.2);
      padding: 8px 20px;
      border-radius: 50px;
      font-size: 14px;
      margin-top: 12px;
      backdrop-filter: blur(10px);
    }
    .subtitle { opacity: 0.9; font-size: 14px; position: relative; z-index: 1; }
    .content { padding: 40px; }
    .metrics {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 20px;
      margin-bottom: 40px;
    }
    .metric {
      background: linear-gradient(135deg, #f8f9ff 0%, #f0f4ff 100%);
      border-radius: 16px;
      padding: 24px;
      text-align: center;
      border: 1px solid #e8ecf4;
    }
    .metric-value { 
      font-size: 28px; 
      font-weight: 700; 
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      background-clip: text;
    }
    .metric-value.success { background: linear-gradient(135deg, #10b981 0%, #059669 100%); -webkit-background-clip: text; background-clip: text; }
    .metric-value.warning { background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); -webkit-background-clip: text; background-clip: text; }
    .metric-label { font-size: 12px; color: #6b7280; margin-top: 8px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px; }
    .section-title {
      font-size: 18px;
      font-weight: 600;
      color: #1a1a2e;
      margin-bottom: 20px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .section-title::before {
      content: '';
      width: 4px;
      height: 24px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      border-radius: 2px;
    }
    table { width: 100%; border-collapse: separate; border-spacing: 0; margin-top: 8px; }
    thead tr { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
    th { 
      padding: 16px 20px; 
      text-align: left; 
      font-weight: 600; 
      font-size: 12px; 
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: white;
    }
    th:first-child { border-radius: 12px 0 0 0; }
    th:last-child { border-radius: 0 12px 0 0; }
    td { 
      padding: 16px 20px; 
      border-bottom: 1px solid #f0f4f8;
      font-size: 14px;
    }
    tr:last-child td { border-bottom: none; }
    tr:last-child td:first-child { border-radius: 0 0 0 12px; }
    tr:last-child td:last-child { border-radius: 0 0 12px 0; }
    tbody tr { transition: background 0.2s; }
    tbody tr:nth-child(even) { background: #f8fafc; }
    .status { 
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      border-radius: 50px;
      font-size: 12px;
      font-weight: 600;
    }
    .status-paid { background: #d1fae5; color: #065f46; }
    .status-unpaid { background: #fee2e2; color: #991b1b; }
    .status-partial { background: #fef3c7; color: #92400e; }
    .status-none { background: #f3f4f6; color: #6b7280; }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .currency { font-weight: 600; font-family: 'SF Mono', 'Roboto Mono', monospace; }
    .currency.success { color: #059669; }
    .footer {
      background: #f8fafc;
      padding: 24px 40px;
      text-align: center;
      font-size: 12px;
      color: #6b7280;
      border-top: 1px solid #e8ecf4;
    }
    .footer strong { color: #667eea; }
    .total-row td { 
      background: linear-gradient(135deg, #f0f4ff 0%, #e8ecf4 100%) !important;
      font-weight: 700;
      border-top: 2px solid #667eea;
    }
    @media print { 
      body { 
        background: white !important; 
        padding: 0 !important;
        print-color-adjust: exact; 
        -webkit-print-color-adjust: exact; 
      }
      .container { box-shadow: none; }
    }
  `;

  const handleExportPartnerPDF = (partnerId: string) => {
    const partner = partners.find(p => p.id === partnerId);
    if (!partner) return;

    const partnerData = groupedByPartner[partnerId] || [];
    const totalCommission = partnerData.reduce((sum, item) => sum + item.commissionValue, 0);
    const totalRevenue = partnerData.reduce((sum, item) => sum + item.paymentStatus.total, 0);
    const paidCount = partnerData.filter(item => item.paymentStatus.status === "paid").length;
    const unpaidCount = partnerData.filter(item => item.paymentStatus.status === "unpaid" || item.paymentStatus.status === "partial").length;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const monthLabel = selectedMonth ? formatMonthLabel(selectedMonth) : "Todos os meses";

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Relatório - ${partner.name}</title>
          <style>${getPDFStyles()}</style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">GLEEBEM • RELATÓRIO DE PARCERIA</div>
              <h1>${partner.name}</h1>
              <p class="subtitle">${monthLabel}</p>
              <div class="partner-badge">📊 ${partnerData.length} empresa${partnerData.length !== 1 ? 's' : ''} vinculada${partnerData.length !== 1 ? 's' : ''}</div>
            </div>
            
            <div class="content">
              <div class="metrics">
                <div class="metric">
                  <div class="metric-value">${partnerData.length}</div>
                  <div class="metric-label">Empresas</div>
                </div>
                <div class="metric">
                  <div class="metric-value success">${paidCount}</div>
                  <div class="metric-label">Pagamentos OK</div>
                </div>
                <div class="metric">
                  <div class="metric-value warning">${unpaidCount}</div>
                  <div class="metric-label">Pendentes</div>
                </div>
                <div class="metric">
                  <div class="metric-value">${formatCurrency(totalCommission)}</div>
                  <div class="metric-label">Comissão Total</div>
                </div>
              </div>

              <div class="section-title">Detalhamento por Empresa</div>
              
              <table>
                <thead>
                  <tr>
                    <th>Empresa</th>
                    <th class="text-center">Comissão</th>
                    <th class="text-center">Status</th>
                    <th class="text-right">Faturamento</th>
                    <th class="text-right">Valor Comissão</th>
                  </tr>
                </thead>
                <tbody>
                  ${partnerData.map(item => `
                    <tr>
                      <td><strong>${item.cliente_nome}</strong></td>
                      <td class="text-center">${item.commission_percentage}%</td>
                      <td class="text-center">
                        <span class="status ${
                          item.paymentStatus.status === "paid" ? "status-paid" : 
                          item.paymentStatus.status === "unpaid" ? "status-unpaid" : 
                          item.paymentStatus.status === "partial" ? "status-partial" : "status-none"
                        }">
                          ${item.paymentStatus.status === "paid" ? "✓ Pago" :
                            item.paymentStatus.status === "unpaid" ? "✗ Não Pago" :
                            item.paymentStatus.status === "partial" ? "◐ Parcial" : "— Sem dados"}
                        </span>
                      </td>
                      <td class="text-right currency">${item.paymentStatus.total > 0 ? formatCurrency(item.paymentStatus.total) : "—"}</td>
                      <td class="text-right currency success">${item.commissionValue > 0 ? formatCurrency(item.commissionValue) : "—"}</td>
                    </tr>
                  `).join("")}
                  <tr class="total-row">
                    <td colspan="3"><strong>TOTAL</strong></td>
                    <td class="text-right currency"><strong>${formatCurrency(totalRevenue)}</strong></td>
                    <td class="text-right currency success"><strong>${formatCurrency(totalCommission)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
            
            <div class="footer">
              Relatório gerado automaticamente em <strong>${new Date().toLocaleDateString("pt-BR", { 
                day: '2-digit', 
                month: 'long', 
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}</strong> • Gleebem Hub Gerencial
            </div>
          </div>
        </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 300);
  };

  const handleExportPDF = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const monthLabel = selectedMonth ? formatMonthLabel(selectedMonth) : "Todos os meses";

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Relatório Geral de Parcerias - ${monthLabel}</title>
          <style>${getPDFStyles()}</style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">GLEEBEM • RELATÓRIO DE PARCERIAS</div>
              <h1>Relatório Geral</h1>
              <p class="subtitle">${monthLabel}</p>
              <div class="partner-badge">📊 ${summaryStats.totalPartners} parceiro${summaryStats.totalPartners !== 1 ? 's' : ''} • ${summaryStats.totalClients} empresa${summaryStats.totalClients !== 1 ? 's' : ''}</div>
            </div>
            
            <div class="content">
              <div class="metrics">
                <div class="metric">
                  <div class="metric-value">${summaryStats.totalPartners}</div>
                  <div class="metric-label">Parceiros</div>
                </div>
                <div class="metric">
                  <div class="metric-value">${summaryStats.totalClients}</div>
                  <div class="metric-label">Empresas</div>
                </div>
                <div class="metric">
                  <div class="metric-value success">${summaryStats.paidClients}</div>
                  <div class="metric-label">Pagos</div>
                </div>
                <div class="metric">
                  <div class="metric-value">${formatCurrency(summaryStats.totalCommissionValue)}</div>
                  <div class="metric-label">Comissão Total</div>
                </div>
              </div>

              ${partners.filter(p => groupedByPartner[p.id]?.length > 0).map(partner => {
                const partnerData = groupedByPartner[partner.id] || [];
                const totalCommission = partnerData.reduce((sum, item) => sum + item.commissionValue, 0);
                const totalRevenue = partnerData.reduce((sum, item) => sum + item.paymentStatus.total, 0);
                const paidCount = partnerData.filter(item => item.paymentStatus.status === "paid").length;
                
                return `
                  <div class="section-title">${partner.name} <span style="font-weight: 400; font-size: 14px; color: #6b7280;">(${paidCount}/${partnerData.length} pagos)</span></div>
                  
                  <table style="margin-bottom: 32px;">
                    <thead>
                      <tr>
                        <th>Empresa</th>
                        <th class="text-center">Comissão</th>
                        <th class="text-center">Status</th>
                        <th class="text-right">Faturamento</th>
                        <th class="text-right">Valor Comissão</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${partnerData.map(item => `
                        <tr>
                          <td><strong>${item.cliente_nome}</strong></td>
                          <td class="text-center">${item.commission_percentage}%</td>
                          <td class="text-center">
                            <span class="status ${
                              item.paymentStatus.status === "paid" ? "status-paid" : 
                              item.paymentStatus.status === "unpaid" ? "status-unpaid" : 
                              item.paymentStatus.status === "partial" ? "status-partial" : "status-none"
                            }">
                              ${item.paymentStatus.status === "paid" ? "✓ Pago" :
                                item.paymentStatus.status === "unpaid" ? "✗ Não Pago" :
                                item.paymentStatus.status === "partial" ? "◐ Parcial" : "— Sem dados"}
                            </span>
                          </td>
                          <td class="text-right currency">${item.paymentStatus.total > 0 ? formatCurrency(item.paymentStatus.total) : "—"}</td>
                          <td class="text-right currency success">${item.commissionValue > 0 ? formatCurrency(item.commissionValue) : "—"}</td>
                        </tr>
                      `).join("")}
                      <tr class="total-row">
                        <td colspan="3"><strong>Subtotal ${partner.name}</strong></td>
                        <td class="text-right currency"><strong>${formatCurrency(totalRevenue)}</strong></td>
                        <td class="text-right currency success"><strong>${formatCurrency(totalCommission)}</strong></td>
                      </tr>
                    </tbody>
                  </table>
                `;
              }).join("")}
            </div>
            
            <div class="footer">
              Relatório gerado automaticamente em <strong>${new Date().toLocaleDateString("pt-BR", { 
                day: '2-digit', 
                month: 'long', 
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}</strong> • Gleebem Hub Gerencial
            </div>
          </div>
        </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 300);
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
                    <div className="flex justify-end mt-4">
                      <Button 
                        variant="outline" 
                        size="sm" 
                        onClick={() => handleExportPartnerPDF(partner.id)}
                        className="gap-2"
                      >
                        <FileDown className="h-4 w-4" />
                        Exportar Relatório
                      </Button>
                    </div>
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
