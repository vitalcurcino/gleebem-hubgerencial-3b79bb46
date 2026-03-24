import { useEffect, useState, useMemo, useRef } from "react";
import { supabase } from "../../integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { Badge } from "../ui/badge";
import { Skeleton } from "../ui/skeleton";
import { Users, Building2, Percent, CheckCircle2, XCircle, AlertTriangle, Search, FileDown, Clock, TrendingUp } from "lucide-react";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "../ui/accordion";
import { PartnersManager } from "./PartnersManager";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, Legend } from "recharts";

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
  mes_referencia: string;
  data_pagamento?: string | null;
  mes_pagamento?: string | null;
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
  const [allRevenueData, setAllRevenueData] = useState<RevenueClient[]>([]); // All months for pending calculation
  const [revenueByClientWithPayment, setRevenueByClientWithPayment] = useState<RevenueClient[]>([]); // Clientes pagos no mÃƒÂªs selecionado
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
      loadRevenueByClientWithPayment(selectedMonth);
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

      // Load all months using pagination to avoid 1000 row limit
      const allMonthsSet = new Set<string>();
      let pageMonths = 0;
      const pageSizeMonths = 1000;
      let hasMoreMonths = true;
      
      while (hasMoreMonths) {
        const { data: monthsChunk } = await supabase
          .from("revenue_by_client")
          .select("mes_referencia")
          .order("mes_referencia", { ascending: false })
          .range(pageMonths * pageSizeMonths, (pageMonths + 1) * pageSizeMonths - 1);
        
        if (monthsChunk && monthsChunk.length > 0) {
          monthsChunk.forEach(m => allMonthsSet.add(m.mes_referencia));
          hasMoreMonths = monthsChunk.length === pageSizeMonths;
          pageMonths++;
        } else {
          hasMoreMonths = false;
        }
      }
      
      const uniqueMonths = [...allMonthsSet].sort().reverse(); // descending order
      setMonths(uniqueMonths);

      // Load all revenue data with pagination for pending calculations
      const allRevenueDataArray: RevenueClient[] = [];
      let pageRevenue = 0;
      const pageSizeRevenue = 1000;
      let hasMoreRevenue = true;
      
      while (hasMoreRevenue) {
        const { data: revenueChunk } = await supabase
          .from("revenue_by_client")
          .select("cliente_nome, valor_total, valor_pago, valor_nao_pago, mes_referencia, data_pagamento, mes_pagamento")
          .order("mes_referencia", { ascending: false })
          .range(pageRevenue * pageSizeRevenue, (pageRevenue + 1) * pageSizeRevenue - 1);
        
        if (revenueChunk && revenueChunk.length > 0) {
          allRevenueDataArray.push(...(revenueChunk as RevenueClient[]));
          hasMoreRevenue = revenueChunk.length === pageSizeRevenue;
          pageRevenue++;
        } else {
          hasMoreRevenue = false;
        }
      }

      setAllRevenueData(allRevenueDataArray);
      
      if (uniqueMonths.length > 0) {
        // Selecionar o mÃƒÂªs atual se disponÃƒÂ­vel, senÃƒÂ£o o mais recente (ÃƒÂºltimo da lista ordenada)
        const now = new Date();
        const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        const sortedMonths = [...uniqueMonths].sort();
        const monthToSelect = sortedMonths.includes(currentMonth) ? currentMonth : sortedMonths[sortedMonths.length - 1];
        setSelectedMonth(monthToSelect);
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
        .select("cliente_nome, valor_total, valor_pago, valor_nao_pago, mes_referencia, data_pagamento, mes_pagamento")
        .eq("mes_referencia", month);

      setRevenueData((data || []) as RevenueClient[]);
    } catch (error) {
      console.error("Error loading revenue data:", error);
    }
  };

  // NOVO: Carregar dados de clientes pagos no mÃƒÂªs selecionado (para detectar "Recebido Anterior")
  const loadRevenueByClientWithPayment = async (month: string) => {
    try {
      const { data } = await supabase
        .from("revenue_by_client")
        .select("cliente_nome, valor_total, valor_pago, valor_nao_pago, mes_referencia, data_pagamento, mes_pagamento")
        .eq("mes_pagamento", month)
        .gt("valor_pago", 0);

      setRevenueByClientWithPayment((data || []) as RevenueClient[]);
    } catch (error) {
      console.error("Error loading revenue by client with payment:", error);
    }
  };

  const formatMonthLabel = (month: string) => {
    const [year, m] = month.split("-");
    const monthNames = [
      "Janeiro", "Fevereiro", "MarÃƒÂ§o", "Abril", "Maio", "Junho",
      "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
    ];
    return `${monthNames[parseInt(m) - 1]} ${year}`;
  };

  const formatMonthShort = (month: string) => {
    const [year, m] = month.split("-");
    const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
    return `${monthNames[parseInt(m) - 1]}/${year.slice(2)}`;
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

  // Calculate pending commissions from previous months that are STILL unpaid
  // A pending amount from a previous month is considered "accumulated" if it hasn't been settled
  const getPendingFromPreviousMonths = useMemo(() => {
    if (!selectedMonth || months.length === 0) return new Map<string, { total: number; details: Array<{ month: string; amount: number }> }>();
    
    const currentMonthIndex = months.indexOf(selectedMonth);
    const previousMonths = months.slice(currentMonthIndex + 1); // older months (descending order, so +1 means older)
    
    const pendingByClient = new Map<string, { total: number; details: Array<{ month: string; amount: number }> }>();
    
    commissions.forEach(commission => {
      const details: Array<{ month: string; amount: number }> = [];
      let totalPendingCommission = 0;
      
      previousMonths.forEach(month => {
        const clientRevenue = allRevenueData.find(
          r => r.cliente_nome.toLowerCase() === commission.cliente_nome.toLowerCase() && r.mes_referencia === month
        );
        
        // If this month has unpaid value, it's a pending commission that hasn't been settled
        if (clientRevenue && clientRevenue.valor_nao_pago > 0) {
          const pendingCommission = (clientRevenue.valor_nao_pago * commission.commission_percentage) / 100;
          totalPendingCommission += pendingCommission;
          details.push({ month, amount: pendingCommission });
        }
      });
      
      if (totalPendingCommission > 0) {
        pendingByClient.set(commission.cliente_nome, { total: totalPendingCommission, details });
      }
    });
    
    return pendingByClient;
  }, [selectedMonth, months, commissions, allRevenueData]);

  // NOVO: Calcular "Recebido Anterior" - dados de meses anteriores pagos no mÃƒÂªs selecionado
  const getReceivedFromPreviousMonths = useMemo(() => {
    if (!selectedMonth || revenueByClientWithPayment.length === 0) {
      return new Map<string, { total: number; details: Array<{ month: string; amount: number }> }>();
    }
    
    const receivedByClient = new Map<string, { total: number; details: Array<{ month: string; amount: number }> }>();
    
    commissions.forEach(commission => {
      const details: Array<{ month: string; amount: number }> = [];
      let totalReceivedCommission = 0;
      
      // Encontrar clientes pagos no mÃƒÂªs selecionado (mes_pagamento = selectedMonth)
      // que sÃƒÂ£o de meses anteriores (mes_referencia < selectedMonth)
      const clientRecords = revenueByClientWithPayment.filter(
        record => 
          record.cliente_nome.toLowerCase() === commission.cliente_nome.toLowerCase() &&
          record.mes_pagamento === selectedMonth &&
          record.mes_referencia !== selectedMonth && // De mÃƒÂªs diferente
          record.mes_referencia < selectedMonth // De mÃƒÂªs anterior
      );
      
      clientRecords.forEach(record => {
        const commissionAmount = (record.valor_pago * commission.commission_percentage) / 100;
        totalReceivedCommission += commissionAmount;
        details.push({ month: record.mes_referencia, amount: commissionAmount });
      });
      
      if (totalReceivedCommission > 0) {
        receivedByClient.set(commission.cliente_nome, { total: totalReceivedCommission, details });
      }
    });
    
    return receivedByClient;
  }, [selectedMonth, commissions, revenueByClientWithPayment]);

  // Create enriched data combining partners, commissions, and payment status
  const enrichedData = useMemo(() => {
    const data: Array<{
      partner: Partner;
      cliente_nome: string;
      commission_percentage: number;
      commission_notes: string | null;
      paymentStatus: ReturnType<typeof getPaymentStatus>;
      commissionValuePaid: number; // Commission from paid invoices (current month)
      commissionValuePending: number; // Commission from pending invoices
      pendingFromPreviousMonths: number; // Accumulated pending from previous months (still unpaid)
      pendingDetails: Array<{ month: string; amount: number }>; // Details of which months are pending
      receivedFromPreviousMonths: number; // NOVO: Faturas de meses anteriores pagas neste mÃƒÂªs
      receivedDetails: Array<{ month: string; amount: number }>; // NOVO: Detalhes de quais meses foram pagos
    }> = [];

    commissions.forEach(commission => {
      const partner = partners.find(p => p.id === commission.partner_id);
      if (!partner) return;

      const paymentStatus = getPaymentStatus(commission.cliente_nome);
      const commissionValuePaid = (paymentStatus.paid * commission.commission_percentage) / 100;
      const commissionValuePending = (paymentStatus.pending * commission.commission_percentage) / 100;
      const pendingData = getPendingFromPreviousMonths.get(commission.cliente_nome);
      const pendingFromPreviousMonths = pendingData?.total || 0;
      const pendingDetails = pendingData?.details || [];
      
      // NOVO: Recebido de meses anteriores
      const receivedData = getReceivedFromPreviousMonths.get(commission.cliente_nome);
      const receivedFromPreviousMonths = receivedData?.total || 0;
      const receivedDetails = receivedData?.details || [];

      data.push({
        partner,
        cliente_nome: commission.cliente_nome,
        commission_percentage: commission.commission_percentage,
        commission_notes: commission.notes,
        paymentStatus,
        commissionValuePaid,
        commissionValuePending,
        pendingFromPreviousMonths,
        pendingDetails,
        receivedFromPreviousMonths,
        receivedDetails,
      });
    });

    return data;
  }, [partners, commissions, revenueData, getPendingFromPreviousMonths, getReceivedFromPreviousMonths]);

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
    const totalCommissionPaid = filteredData.reduce((sum, item) => sum + item.commissionValuePaid, 0);
    const totalCommissionPending = filteredData.reduce((sum, item) => sum + item.commissionValuePending, 0);
    const totalPendingFromPrevious = filteredData.reduce((sum, item) => sum + item.pendingFromPreviousMonths, 0);
    const totalReceivedFromPrevious = filteredData.reduce((sum, item) => sum + item.receivedFromPreviousMonths, 0);
    const paidClients = filteredData.filter(item => item.paymentStatus.status === "paid").length;
    const unpaidClients = filteredData.filter(item => 
      item.paymentStatus.status === "unpaid" || item.paymentStatus.status === "partial"
    ).length;

    return { 
      totalPartners, 
      totalClients, 
      totalCommissionPaid, 
      totalCommissionPending,
      totalPendingFromPrevious,
      totalReceivedFromPrevious,
      paidClients, 
      unpaidClients 
    };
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
    const COLORS = ["#0966ff", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6", "#7cb6ff", "#ec4899", "#84cc16"];
    
    return partners
      .map((partner, index) => {
        const partnerData = groupedByPartner[partner.id] || [];
        const paidCommission = partnerData.reduce((sum, item) => sum + item.commissionValuePaid, 0);
        const pendingCommission = partnerData.reduce((sum, item) => sum + item.commissionValuePending, 0);
        const pendingFromPrevious = partnerData.reduce((sum, item) => sum + item.pendingFromPreviousMonths, 0);
        const receivedFromPrevious = partnerData.reduce((sum, item) => sum + item.receivedFromPreviousMonths, 0);
        const clientCount = partnerData.length;
        
        return {
          name: partner.name.length > 15 ? partner.name.substring(0, 15) + "..." : partner.name,
          fullName: partner.name,
          pago: paidCommission,
          recebidoAnterior: receivedFromPrevious,
          pendente: pendingCommission,
          acumulado: pendingFromPrevious,
          empresas: clientCount,
          color: COLORS[index % COLORS.length],
        };
      })
      .filter(p => p.pago > 0 || p.pendente > 0 || p.acumulado > 0 || p.recebidoAnterior > 0)
      .sort((a, b) => (b.pago + b.recebidoAnterior + b.pendente + b.acumulado) - (a.pago + a.recebidoAnterior + a.pendente + a.acumulado));
  }, [partners, groupedByPartner]);

  const reportRef = useRef<HTMLDivElement>(null);

  // Beautiful PDF styling - Dark Theme
  const getPDFStyles = () => `
    @page { 
      size: landscape; 
      margin: 15mm;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { 
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; 
      color: #e2e8f0; 
      background: #0a0f1a;
      min-height: 100vh;
      padding: 20px;
    }
    .container {
      background: #111827;
      border-radius: 24px;
      box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);
      overflow: hidden;
      max-width: 100%;
      margin: 0 auto;
      border: 1px solid #1f2937;
    }
    .header {
      background: linear-gradient(135deg, #0f766e 0%, #115e59 100%);
      color: white;
      padding: 32px 40px;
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
      background: rgba(255,255,255,0.05);
      border-radius: 50%;
    }
    .header::after {
      content: '';
      position: absolute;
      bottom: -30%;
      left: -10%;
      width: 200px;
      height: 200px;
      background: rgba(255,255,255,0.03);
      border-radius: 50%;
    }
    .logo { font-size: 12px; font-weight: 600; letter-spacing: 2px; opacity: 0.9; margin-bottom: 12px; color: #7cb6ff; }
    h1 { font-size: 28px; font-weight: 700; margin-bottom: 6px; position: relative; z-index: 1; }
    .partner-badge { 
      display: inline-block;
      background: rgba(94, 234, 212, 0.2);
      padding: 6px 16px;
      border-radius: 50px;
      font-size: 12px;
      margin-top: 10px;
      color: #7cb6ff;
      border: 1px solid rgba(94, 234, 212, 0.3);
    }
    .subtitle { opacity: 0.9; font-size: 13px; position: relative; z-index: 1; }
    .content { padding: 30px 40px; background: #111827; }
    .metrics {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-bottom: 30px;
    }
    .metric {
      background: linear-gradient(135deg, #1f2937 0%, #111827 100%);
      border-radius: 12px;
      padding: 16px 20px;
      text-align: center;
      border: 1px solid #374151;
      flex: 1;
      min-width: 100px;
    }
    .metric-value { 
      font-size: 20px; 
      font-weight: 700; 
      color: #7cb6ff;
    }
    .metric-value.success { color: #0966ff; }
    .metric-value.warning { color: #f59e0b; }
    .metric-label { font-size: 10px; color: #9ca3af; margin-top: 6px; font-weight: 500; text-transform: uppercase; letter-spacing: 0.5px; }
    .section-title {
      font-size: 16px;
      font-weight: 600;
      color: #e2e8f0;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .section-title::before {
      content: '';
      width: 4px;
      height: 20px;
      background: linear-gradient(135deg, #0f766e 0%, #7cb6ff 100%);
      border-radius: 2px;
    }
    table { width: 100%; border-collapse: separate; border-spacing: 0; margin-top: 8px; table-layout: fixed; }
    thead tr { background: #1f2937; }
    th { 
      padding: 12px 8px; 
      text-align: left; 
      font-weight: 600; 
      font-size: 10px; 
      text-transform: uppercase;
      letter-spacing: 0.3px;
      color: #9ca3af;
      border-bottom: 1px solid #374151;
    }
    th:first-child { border-radius: 12px 0 0 0; width: 22%; }
    th:nth-child(2) { width: 8%; }
    th:nth-child(3) { width: 12%; }
    th:nth-child(4) { width: 15%; }
    th:nth-child(5) { width: 15%; }
    th:nth-child(6) { width: 13%; }
    th:last-child { border-radius: 0 12px 0 0; width: 15%; }
    td { 
      padding: 10px 8px; 
      border-bottom: 1px solid #1f2937;
      font-size: 12px;
      color: #e2e8f0;
      word-wrap: break-word;
      overflow-wrap: break-word;
    }
    tr:last-child td { border-bottom: none; }
    tr:last-child td:first-child { border-radius: 0 0 0 12px; }
    tr:last-child td:last-child { border-radius: 0 0 12px 0; }
    tbody tr { background: #111827; }
    tbody tr:nth-child(even) { background: #0f172a; }
    .status { 
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 10px;
      border-radius: 50px;
      font-size: 10px;
      font-weight: 600;
    }
    .status-paid { background: rgba(34, 197, 94, 0.2); color: #0966ff; border: 1px solid rgba(34, 197, 94, 0.3); }
    .status-unpaid { background: rgba(239, 68, 68, 0.2); color: #ef4444; border: 1px solid rgba(239, 68, 68, 0.3); }
    .status-partial { background: rgba(245, 158, 11, 0.2); color: #f59e0b; border: 1px solid rgba(245, 158, 11, 0.3); }
    .status-none { background: rgba(107, 114, 128, 0.2); color: #9ca3af; border: 1px solid rgba(107, 114, 128, 0.3); }
    .text-right { text-align: right; }
    .text-center { text-align: center; }
    .currency { font-weight: 600; font-family: 'SF Mono', 'Roboto Mono', monospace; font-size: 11px; }
    .currency.success { color: #0966ff; }
    .footer {
      background: #0f172a;
      padding: 20px 40px;
      text-align: center;
      font-size: 11px;
      color: #6b7280;
      border-top: 1px solid #1f2937;
    }
    .footer strong { color: #7cb6ff; }
    .total-row td { 
      background: #1f2937 !important;
      font-weight: 700;
      border-top: 2px solid #0f766e;
    }
    @media print { 
      body { 
        background: #0a0f1a !important; 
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
    const totalCommissionPaid = partnerData.reduce((sum, item) => sum + item.commissionValuePaid, 0);
    const totalCommissionPending = partnerData.reduce((sum, item) => sum + item.commissionValuePending, 0);
    const totalAccumulated = partnerData.reduce((sum, item) => sum + item.pendingFromPreviousMonths, 0);
    const totalReceivedPrevious = partnerData.reduce((sum, item) => sum + item.receivedFromPreviousMonths, 0);
    const totalCommissionGeral = totalCommissionPaid + totalReceivedPrevious; // Soma total incluindo recebido anterior
    const paidCount = partnerData.filter(item => item.paymentStatus.status === "paid").length;
    const unpaidCount = partnerData.filter(item => item.paymentStatus.status === "unpaid" || item.paymentStatus.status === "partial").length;

    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const monthLabel = selectedMonth ? formatMonthLabel(selectedMonth) : "Todos os meses";

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>RelatÃƒÂ³rio - ${partner.name}</title>
          <style>${getPDFStyles()}</style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">GLEEBEM Ã¢â‚¬Â¢ RELATÃƒâ€œRIO DE PARCERIA</div>
              <h1>${partner.name}</h1>
              <p class="subtitle">${monthLabel}</p>
              <div class="partner-badge">Ã°Å¸â€œÅ  ${partnerData.length} empresa${partnerData.length !== 1 ? 's' : ''} vinculada${partnerData.length !== 1 ? 's' : ''}</div>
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
                  <div class="metric-value">${formatCurrency(totalCommissionPaid)}</div>
                  <div class="metric-label">ComissÃƒÂ£o MÃƒÂªs</div>
                </div>
                ${totalReceivedPrevious > 0 ? `
                <div class="metric">
                  <div class="metric-value" style="color: #7cb6ff;">${formatCurrency(totalReceivedPrevious)}</div>
                  <div class="metric-label">Receb. Anterior</div>
                </div>
                ` : ''}
                <div class="metric">
                  <div class="metric-value success">${formatCurrency(totalCommissionGeral)}</div>
                  <div class="metric-label">TOTAL COMISSÃƒÆ’O</div>
                </div>
              </div>

              <div class="section-title">Detalhamento por Empresa</div>
              
              <table>
                <thead>
                  <tr>
                    <th>Empresa</th>
                    <th class="text-center">%</th>
                    <th class="text-center">Status</th>
                    <th class="text-right">ComissÃƒÂ£o MÃƒÂªs</th>
                    <th class="text-right">Receb. Anterior</th>
                    <th class="text-right">Pendente</th>
                    <th class="text-right">Acumulado</th>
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
                          ${item.paymentStatus.status === "paid" ? "Ã¢Å“â€œ Pago" :
                            item.paymentStatus.status === "unpaid" ? "Ã¢Å“â€” NÃƒÂ£o Pago" :
                            item.paymentStatus.status === "partial" ? "Ã¢â€”Â Parcial" : "Ã¢â‚¬â€ Sem dados"}
                        </span>
                      </td>
                      <td class="text-right currency success">${item.commissionValuePaid > 0 ? formatCurrency(item.commissionValuePaid) : "Ã¢â‚¬â€"}</td>
                      <td class="text-right">
                        ${item.receivedFromPreviousMonths > 0 ? `
                          <span class="currency" style="color: #7cb6ff;">${formatCurrency(item.receivedFromPreviousMonths)}</span>
                          <br><span style="font-size: 10px; color: #9ca3af;">${item.receivedDetails.map(d => formatMonthShort(d.month)).join(', ')}</span>
                        ` : "Ã¢â‚¬â€"}
                      </td>
                      <td class="text-right currency" style="color: #f59e0b;">${item.commissionValuePending > 0 ? formatCurrency(item.commissionValuePending) : "Ã¢â‚¬â€"}</td>
                      <td class="text-right">
                        ${item.pendingFromPreviousMonths > 0 ? `
                          <span class="currency" style="color: #ef4444;">${formatCurrency(item.pendingFromPreviousMonths)}</span>
                          <br><span style="font-size: 10px; color: #9ca3af;">${item.pendingDetails.map(d => formatMonthShort(d.month)).join(', ')}</span>
                        ` : "Ã¢â‚¬â€"}
                      </td>
                    </tr>
                  `).join("")}
                  <tr class="total-row">
                    <td colspan="3"><strong>TOTAL</strong></td>
                    <td class="text-right currency success"><strong>${formatCurrency(totalCommissionPaid)}</strong></td>
                    <td class="text-right currency" style="color: #7cb6ff;"><strong>${formatCurrency(totalReceivedPrevious)}</strong></td>
                    <td class="text-right currency" style="color: #f59e0b;"><strong>${formatCurrency(totalCommissionPending)}</strong></td>
                    <td class="text-right currency" style="color: #ef4444;"><strong>${formatCurrency(totalAccumulated)}</strong></td>
                  </tr>
                  <tr class="total-row" style="background: linear-gradient(135deg, #0966ff20, #0966ff10);">
                    <td colspan="4"><strong>Ã°Å¸â€™Â° COMISSÃƒÆ’O TOTAL A PAGAR</strong></td>
                    <td colspan="3" class="text-right currency success" style="font-size: 18px;"><strong>${formatCurrency(totalCommissionGeral)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
            
            <div class="footer">
              RelatÃƒÂ³rio gerado automaticamente em <strong>${new Date().toLocaleDateString("pt-BR", { 
                day: '2-digit', 
                month: 'long', 
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}</strong> Ã¢â‚¬Â¢ Gleebem Hub Gerencial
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
          <title>RelatÃƒÂ³rio Geral de Parcerias - ${monthLabel}</title>
          <style>${getPDFStyles()}</style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo">GLEEBEM Ã¢â‚¬Â¢ RELATÃƒâ€œRIO DE PARCERIAS</div>
              <h1>RelatÃƒÂ³rio Geral</h1>
              <p class="subtitle">${monthLabel}</p>
              <div class="partner-badge">Ã°Å¸â€œÅ  ${summaryStats.totalPartners} parceiro${summaryStats.totalPartners !== 1 ? 's' : ''} Ã¢â‚¬Â¢ ${summaryStats.totalClients} empresa${summaryStats.totalClients !== 1 ? 's' : ''}</div>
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
                  <div class="metric-value">${formatCurrency(summaryStats.totalCommissionPaid)}</div>
                  <div class="metric-label">ComissÃƒÂ£o MÃƒÂªs</div>
                </div>
                ${summaryStats.totalReceivedFromPrevious > 0 ? `
                <div class="metric">
                  <div class="metric-value" style="color: #7cb6ff;">${formatCurrency(summaryStats.totalReceivedFromPrevious)}</div>
                  <div class="metric-label">Receb. Anterior</div>
                </div>
                ` : ''}
                <div class="metric">
                  <div class="metric-value success">${formatCurrency(summaryStats.totalCommissionPaid + summaryStats.totalReceivedFromPrevious)}</div>
                  <div class="metric-label">TOTAL COMISSÃƒÆ’O</div>
                </div>
              </div>

              ${partners.filter(p => groupedByPartner[p.id]?.length > 0).map(partner => {
                const partnerData = groupedByPartner[partner.id] || [];
                const totalCommissionPaidPartner = partnerData.reduce((sum, item) => sum + item.commissionValuePaid, 0);
                const totalCommissionPendingPartner = partnerData.reduce((sum, item) => sum + item.commissionValuePending, 0);
                const totalAccumulatedPartner = partnerData.reduce((sum, item) => sum + item.pendingFromPreviousMonths, 0);
                const totalReceivedPreviousPartner = partnerData.reduce((sum, item) => sum + item.receivedFromPreviousMonths, 0);
                const totalGeralPartner = totalCommissionPaidPartner + totalReceivedPreviousPartner;
                const paidCount = partnerData.filter(item => item.paymentStatus.status === "paid").length;
                
                return `
                  <div class="section-title">${partner.name} <span style="font-weight: 400; font-size: 14px; color: #9ca3af;">(${paidCount}/${partnerData.length} pagos) Ã¢â‚¬Â¢ Total: ${formatCurrency(totalGeralPartner)}</span></div>
                  
                  <table style="margin-bottom: 32px;">
                    <thead>
                      <tr>
                        <th>Empresa</th>
                        <th class="text-center">%</th>
                        <th class="text-center">Status</th>
                        <th class="text-right">MÃƒÂªs</th>
                        <th class="text-right">Receb. Ant.</th>
                        <th class="text-right">Pendente</th>
                        <th class="text-right">Acumulado</th>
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
                              ${item.paymentStatus.status === "paid" ? "Ã¢Å“â€œ" :
                                item.paymentStatus.status === "unpaid" ? "Ã¢Å“â€”" :
                                item.paymentStatus.status === "partial" ? "Ã¢â€”Â" : "Ã¢â‚¬â€"}
                            </span>
                          </td>
                          <td class="text-right currency success">${item.commissionValuePaid > 0 ? formatCurrency(item.commissionValuePaid) : "Ã¢â‚¬â€"}</td>
                          <td class="text-right">
                            ${item.receivedFromPreviousMonths > 0 ? `
                              <span class="currency" style="color: #7cb6ff;">${formatCurrency(item.receivedFromPreviousMonths)}</span>
                            ` : "Ã¢â‚¬â€"}
                          </td>
                          <td class="text-right currency" style="color: #f59e0b;">${item.commissionValuePending > 0 ? formatCurrency(item.commissionValuePending) : "Ã¢â‚¬â€"}</td>
                          <td class="text-right">
                            ${item.pendingFromPreviousMonths > 0 ? `
                              <span class="currency" style="color: #ef4444;">${formatCurrency(item.pendingFromPreviousMonths)}</span>
                            ` : "Ã¢â‚¬â€"}
                          </td>
                        </tr>
                      `).join("")}
                      <tr class="total-row">
                        <td colspan="3"><strong>Subtotal ${partner.name}</strong></td>
                        <td class="text-right currency success"><strong>${formatCurrency(totalCommissionPaidPartner)}</strong></td>
                        <td class="text-right currency" style="color: #7cb6ff;"><strong>${formatCurrency(totalReceivedPreviousPartner)}</strong></td>
                        <td class="text-right currency" style="color: #f59e0b;"><strong>${formatCurrency(totalCommissionPendingPartner)}</strong></td>
                        <td class="text-right currency" style="color: #ef4444;"><strong>${formatCurrency(totalAccumulatedPartner)}</strong></td>
                      </tr>
                      <tr class="total-row" style="background: linear-gradient(135deg, #0966ff20, #0966ff10);">
                        <td colspan="4"><strong>Ã°Å¸â€™Â° COMISSÃƒÆ’O ${partner.name}</strong></td>
                        <td colspan="3" class="text-right currency success" style="font-size: 16px;"><strong>${formatCurrency(totalGeralPartner)}</strong></td>
                      </tr>
                    </tbody>
                  </table>
                `;
              }).join("")}
            </div>
            
            <div class="footer">
              RelatÃƒÂ³rio gerado automaticamente em <strong>${new Date().toLocaleDateString("pt-BR", { 
                day: '2-digit', 
                month: 'long', 
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}</strong> Ã¢â‚¬Â¢ Gleebem Hub Gerencial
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
        <div>
          <h2 className="text-lg font-semibold text-foreground">GestÃƒÂ£o de Parcerias</h2>
          <p className="text-xs text-muted-foreground mt-1">
            ComissÃƒÂµes pendentes serÃƒÂ£o pagas quando a empresa efetuar o pagamento
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleExportPDF} className="gap-2">
            <FileDown className="h-4 w-4" />
            Exportar PDF
          </Button>
          <PartnersManager onUpdate={loadData} />
        </div>
      </div>

      {/* Alert about pending commissions */}
      {summaryStats.totalCommissionPending > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 md:p-4">
          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-amber-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-sm font-medium text-foreground">
                {formatCurrency(summaryStats.totalCommissionPending)} em comissÃƒÂµes pendentes
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Essas comissÃƒÂµes serÃƒÂ£o incluÃƒÂ­das no pagamento do parceiro quando as empresas efetuarem o pagamento. 
                Verifique no prÃƒÂ³ximo mÃƒÂªs se houve regularizaÃƒÂ§ÃƒÂ£o.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 md:gap-4">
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
                <p className="text-xs text-muted-foreground">ComissÃƒÂ£o MÃƒÂªs</p>
                <p className="text-lg font-bold text-success truncate">{formatCurrency(summaryStats.totalCommissionPaid)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* NOVO: Card Recebido Anterior */}
        <Card className="border-border/50 bg-card/50 border-l-2 border-l-blue-500">
          <CardContent className="p-3 md:p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-blue-500/10">
                <TrendingUp className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Recebido Anterior</p>
                <p className="text-lg font-bold text-blue-500 truncate">{formatCurrency(summaryStats.totalReceivedFromPrevious)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card ComissÃƒÂ£o Pendente MÃƒÂªs Atual */}
        <Card className="border-border/50 bg-card/50">
          <CardContent className="p-3 md:p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-amber-500/10">
                <Clock className="h-5 w-5 text-amber-500" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pendente (mÃƒÂªs)</p>
                <p className="text-lg font-bold text-amber-500 truncate">{formatCurrency(summaryStats.totalCommissionPending)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Card ComissÃƒÂ£o Acumulada de Meses Anteriores */}
        <Card className="border-border/50 bg-card/50">
          <CardContent className="p-3 md:p-6">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-destructive/10">
                <AlertTriangle className="h-5 w-5 text-destructive" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Acumulado (anterior)</p>
                <p className="text-lg font-bold text-destructive truncate">{formatCurrency(summaryStats.totalPendingFromPrevious)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Chart - Commissions by Partner */}
      {chartData.length > 0 && (
        <Card className="border-border/50 bg-card/50">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">ComissÃƒÂµes por Parceiro</CardTitle>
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
                    formatter={(value: number, name: string) => {
                      const labels: Record<string, string> = {
                        pago: "ComissÃƒÂ£o MÃƒÂªs",
                        recebidoAnterior: "Recebido Anterior",
                        pendente: "Pendente (mÃƒÂªs atual)",
                        acumulado: "Acumulado (meses anteriores)"
                      };
                      return [formatCurrency(value), labels[name] || name];
                    }}
                    labelFormatter={(label, payload) => payload?.[0]?.payload?.fullName || label}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      color: "hsl(var(--foreground))",
                    }}
                  />
                  <Legend 
                    formatter={(value) => {
                      const labels: Record<string, string> = {
                        pago: "MÃƒÂªs Atual",
                        recebidoAnterior: "Recebido Ant.",
                        pendente: "Pendente",
                        acumulado: "Acumulado"
                      };
                      return labels[value] || value;
                    }}
                    wrapperStyle={{ fontSize: "12px" }}
                  />
                  <Bar dataKey="pago" stackId="a" fill="#0966ff" radius={[0, 0, 0, 0]} name="pago" />
                  <Bar dataKey="recebidoAnterior" stackId="a" fill="#7cb6ff" radius={[0, 0, 0, 0]} name="recebidoAnterior" />
                  <Bar dataKey="pendente" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} name="pendente" />
                  <Bar dataKey="acumulado" stackId="a" fill="#ef4444" radius={[0, 4, 4, 0]} name="acumulado" />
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
            <SelectValue placeholder="MÃƒÂªs de referÃƒÂªncia" />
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
              Use o botÃƒÂ£o "Gerenciar Parceiros" para adicionar intermediadores e suas comissÃƒÂµes.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Accordion type="multiple" className="space-y-3">
          {partners.filter(p => groupedByPartner[p.id]?.length > 0).map(partner => {
            const partnerData = groupedByPartner[partner.id] || [];
            const totalCommissionPaid = partnerData.reduce((sum, item) => sum + item.commissionValuePaid, 0);
            const totalCommissionPending = partnerData.reduce((sum, item) => sum + item.commissionValuePending, 0);
            const totalReceivedFromPrev = partnerData.reduce((sum, item) => sum + item.receivedFromPreviousMonths, 0);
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
                    <div className="flex items-center gap-2 md:gap-4 text-sm">
                      <Badge variant="outline" className="bg-success/10 text-success border-success/30">
                        {paidCount}/{partnerData.length} pagos
                      </Badge>
                      <div className="flex flex-col items-end">
                        <span className="font-semibold text-success">{formatCurrency(totalCommissionPaid + totalReceivedFromPrev)}</span>
                        {totalCommissionPending > 0 && (
                          <span className="text-xs text-amber-500">+{formatCurrency(totalCommissionPending)} pendente</span>
                        )}
                      </div>
                    </div>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="overflow-x-auto -mx-4 px-4 pb-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Empresa</TableHead>
                          <TableHead className="text-center">%</TableHead>
                          <TableHead className="text-center">Status</TableHead>
                          <TableHead className="text-right">Faturamento</TableHead>
                          <TableHead className="text-right">ComissÃƒÂ£o MÃƒÂªs</TableHead>
                          <TableHead className="text-right text-blue-500">Receb. Anterior</TableHead>
                          <TableHead className="text-right">Acumulado</TableHead>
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
                                <Badge className="bg-amber-500/10 text-amber-500 border-amber-500/30" title="A comissÃƒÂ£o serÃƒÂ¡ paga quando a empresa efetuar o pagamento">
                                  <Clock className="h-3 w-3 mr-1" />
                                  Aguardando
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
                            <TableCell className="text-right">
                              <div className="flex flex-col items-end">
                                <span className="font-semibold text-success">
                                  {item.commissionValuePaid > 0 ? formatCurrency(item.commissionValuePaid) : "-"}
                                </span>
                                {item.commissionValuePending > 0 && (
                                  <span className="text-xs text-amber-500">
                                    +{formatCurrency(item.commissionValuePending)} pendente
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            {/* NOVA COLUNA: Recebido Anterior */}
                            <TableCell className="text-right">
                              {item.receivedFromPreviousMonths > 0 ? (
                                <div className="flex flex-col items-end gap-0.5">
                                  <span className="font-semibold text-blue-500">
                                    {formatCurrency(item.receivedFromPreviousMonths)}
                                  </span>
                                  <div className="flex flex-wrap justify-end gap-1">
                                    {item.receivedDetails.map((detail, i) => (
                                      <span 
                                        key={i} 
                                        className="text-[10px] bg-blue-500/10 text-blue-500 px-1.5 py-0.5 rounded"
                                        title={`Pago ref. ${formatMonthLabel(detail.month)}: ${formatCurrency(detail.amount)}`}
                                      >
                                        {formatMonthShort(detail.month)}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </TableCell>
                            <TableCell className="text-right">
                              {item.pendingFromPreviousMonths > 0 ? (
                                <div className="flex flex-col items-end gap-0.5">
                                  <span className="font-semibold text-destructive">
                                    {formatCurrency(item.pendingFromPreviousMonths)}
                                  </span>
                                  <div className="flex flex-wrap justify-end gap-1">
                                    {item.pendingDetails.map((detail, i) => (
                                      <span 
                                        key={i} 
                                        className="text-[10px] bg-destructive/10 text-destructive px-1.5 py-0.5 rounded"
                                        title={`Pendente de ${formatMonthLabel(detail.month)}: ${formatCurrency(detail.amount)}`}
                                      >
                                        {formatMonthShort(detail.month)}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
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
                        Exportar RelatÃƒÂ³rio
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
