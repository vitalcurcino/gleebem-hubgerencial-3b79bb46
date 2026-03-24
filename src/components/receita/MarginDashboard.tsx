import { useState, useEffect, useMemo } from "react";
import { supabase } from "../../integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Input } from "../ui/input";
import { Skeleton } from "../ui/skeleton";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { TrendingUp, TrendingDown, DollarSign, Percent, Search, Building2, ArrowUpDown, ArrowUp, ArrowDown, Info, Maximize2, Minimize2, Save, CheckCircle2, AlertCircle, Trash2 } from "lucide-react";
import { Switch } from "../ui/switch";
import { Label } from "../ui/label";
import {
  Tooltip as UITooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "../ui/alert-dialog";
import { MarginConfig } from "./MarginConfig";
import { VidasOverrideManager } from "./VidasOverrideManager";
import { PartnersManager } from "./PartnersManager";
import { useToast } from "../../hooks/use-toast";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";

interface SnapshotSupplierCost {
  supplier_name: string;
  cost_per_life: number;
  service_key: string | null;
}

interface SupplierCost {
  id: string;
  supplier_name: string;
  cost_per_life: number;
  is_active: boolean;
  service_key: string | null; // Maps to servicos JSON key, null = use total vidas
}

interface CompanyServicos {
  vidas_ativas: number;
  servicos: Record<string, number>;
}

interface SupplierCostBreakdown {
  supplier_name: string;
  vidas: number;
  cost_per_life: number;
  total: number;
}

interface ClientMargin {
  cliente_nome: string;
  valor_total: number;
  vidas: number;
  custo_fornecedores: number;
  custo_fornecedores_breakdown: SupplierCostBreakdown[];
  custo_imposto: number;
  custo_comissao: number;
  custo_total: number;
  lucro: number;
  margem_percentual: number;
}

interface MonthlySummary {
  mes_referencia: string;
  valor_total_geral: number;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

const formatPercent = (value: number) =>
  `${value.toFixed(1)}%`;

// Remove accents/diacritics for consistent matching
const removeAccents = (str: string): string => {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
};

interface VidasOverrideData {
  vidas_ativas: number;
  servicos: Record<string, number>;
}

interface Partner {
  id: string;
  name: string;
  clients: Set<string>;
}

export function MarginDashboard() {
  const [loading, setLoading] = useState(true);
  const [months, setMonths] = useState<string[]>([]);
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [suppliers, setSuppliers] = useState<SupplierCost[]>([]);
  const [taxPercentage, setTaxPercentage] = useState<number>(0);
  const [clientData, setClientData] = useState<any[]>([]);
  const [vidasData, setVidasData] = useState<Map<string, number>>(new Map());
  const [servicosData, setServicosData] = useState<Map<string, CompanyServicos>>(new Map());
  const [vidasOverrides, setVidasOverrides] = useState<Map<string, VidasOverrideData>>(new Map());
  const [partnerCommissions, setPartnerCommissions] = useState<Map<string, number>>(new Map());
  const [partners, setPartners] = useState<Partner[]>([]);
  const [selectedPartner, setSelectedPartner] = useState<string>("all");
  const [selectedSupplier, setSelectedSupplier] = useState<string>("all");
  const [monthRevenue, setMonthRevenue] = useState<number>(0);
  const [clientSearch, setClientSearch] = useState("");
  const [sortColumn, setSortColumn] = useState<string>("margem_percentual");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");
  const [showFullNames, setShowFullNames] = useState(false);
  
  // Snapshot states
  const [hasSnapshot, setHasSnapshot] = useState(false);
  const [snapshotData, setSnapshotData] = useState<{ tax_percentage: number; supplier_costs: SnapshotSupplierCost[] } | null>(null);
  const [isSavingSnapshot, setIsSavingSnapshot] = useState(false);
  
  const { toast } = useToast();
  
  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    if (selectedMonth) {
      loadMonthData(selectedMonth);
      loadSnapshot(selectedMonth);
    }
  }, [selectedMonth]);
  
  // Recalculate when suppliers/tax change but only if not using a snapshot
  useEffect(() => {
    if (selectedMonth && !hasSnapshot) {
      loadMonthData(selectedMonth);
    }
  }, [suppliers, taxPercentage]);
  
  // Load snapshot for selected month
  const loadSnapshot = async (month: string) => {
    try {
      const { data, error } = await supabase
        .from("margin_monthly_snapshots")
        .select("tax_percentage, supplier_costs")
        .eq("mes_referencia", month)
        .maybeSingle();
      
      if (error) throw error;
      
      if (data) {
        setHasSnapshot(true);
        const supplierCosts = (data.supplier_costs as unknown as SnapshotSupplierCost[]) || [];
        setSnapshotData({
          tax_percentage: data.tax_percentage,
          supplier_costs: supplierCosts,
        });
        // Override the current tax and suppliers with snapshot data
        setTaxPercentage(data.tax_percentage);
        // Convert snapshot supplier costs to the SupplierCost format
        const snapshotSuppliers: SupplierCost[] = supplierCosts.map((sc, idx) => ({
          id: `snapshot-${idx}`,
          supplier_name: sc.supplier_name,
          cost_per_life: sc.cost_per_life,
          is_active: true,
          service_key: sc.service_key,
        }));
        setSuppliers(snapshotSuppliers);
      } else {
        setHasSnapshot(false);
        setSnapshotData(null);
        // Reload global config when no snapshot exists
        await loadGlobalConfig();
      }
    } catch (error) {
      console.error("Error loading snapshot:", error);
      setHasSnapshot(false);
      setSnapshotData(null);
    }
  };
  
  // Load global (current) config
  const loadGlobalConfig = async () => {
    const [suppliersRes, taxRes] = await Promise.all([
      supabase.from("margin_supplier_costs").select("*").eq("is_active", true),
      supabase.from("margin_tax_config").select("*").maybeSingle(),
    ]);
    
    if (suppliersRes.data) setSuppliers(suppliersRes.data);
    if (taxRes.data) setTaxPercentage(taxRes.data.tax_percentage);
  };
  
  // Save snapshot for current month
  const saveMonthlySnapshot = async () => {
    if (!selectedMonth) return;
    
    setIsSavingSnapshot(true);
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      
      // Convert current suppliers to snapshot format
      const supplierCostsJson = suppliers.map(s => ({
        supplier_name: s.supplier_name,
        cost_per_life: s.cost_per_life,
        service_key: s.service_key,
      }));
      
      const { error } = await supabase
        .from("margin_monthly_snapshots")
        .upsert({
          mes_referencia: selectedMonth,
          tax_percentage: taxPercentage,
          supplier_costs: supplierCostsJson,
          created_by: user?.id,
          updated_at: new Date().toISOString(),
        }, { onConflict: "mes_referencia" });
      
      if (error) throw error;
      
      setHasSnapshot(true);
      setSnapshotData({
        tax_percentage: taxPercentage,
        supplier_costs: supplierCostsJson,
      });
      
      toast({
        title: "ConfiguraÃƒÂ§ÃƒÂ£o salva",
        description: `Snapshot de ${formatMonthLabel(selectedMonth)} gravado com sucesso.`,
      });
    } catch (error) {
      console.error("Error saving snapshot:", error);
      toast({
        title: "Erro ao salvar",
        description: "NÃƒÂ£o foi possÃƒÂ­vel salvar a configuraÃƒÂ§ÃƒÂ£o do mÃƒÂªs.",
        variant: "destructive",
      });
    }
    setIsSavingSnapshot(false);
  };
  
  // Delete snapshot for current month
  const deleteMonthlySnapshot = async () => {
    if (!selectedMonth) return;
    
    try {
      const { error } = await supabase
        .from("margin_monthly_snapshots")
        .delete()
        .eq("mes_referencia", selectedMonth);
      
      if (error) throw error;
      
      setHasSnapshot(false);
      setSnapshotData(null);
      
      // Reload global config
      await loadGlobalConfig();
      
      toast({
        title: "Snapshot removido",
        description: `${formatMonthLabel(selectedMonth)} agora usa a configuraÃƒÂ§ÃƒÂ£o global.`,
      });
    } catch (error) {
      console.error("Error deleting snapshot:", error);
      toast({
        title: "Erro ao remover",
        description: "NÃƒÂ£o foi possÃƒÂ­vel remover o snapshot.",
        variant: "destructive",
      });
    }
  };

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [monthsRes, suppliersRes, taxRes, overridesRes, commissionsRes, partnersRes] = await Promise.all([
        supabase
          .from("revenue_monthly_summary")
          .select("mes_referencia")
          .order("mes_referencia", { ascending: false }),
        supabase.from("margin_supplier_costs").select("*").eq("is_active", true),
        supabase.from("margin_tax_config").select("*").maybeSingle(),
        supabase.from("margin_vidas_overrides").select("cliente_nome, vidas_ativas, servicos"),
        supabase.from("margin_partner_commissions").select("cliente_nome, commission_percentage, partner_id"),
        supabase.from("margin_partners").select("id, name").eq("is_active", true).order("name"),
      ]);

      if (monthsRes.data) {
        const uniqueMonths = [...new Set(monthsRes.data.map((m) => m.mes_referencia))];
        setMonths(uniqueMonths);
        if (uniqueMonths.length > 0) {
          // Selecionar o mÃƒÂªs atual se disponÃƒÂ­vel, senÃƒÂ£o o mais recente (ÃƒÂºltimo da lista ordenada)
          const now = new Date();
          const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
          const sortedMonths = [...uniqueMonths].sort();
          const monthToSelect = sortedMonths.includes(currentMonth) ? currentMonth : sortedMonths[sortedMonths.length - 1];
          setSelectedMonth(monthToSelect);
        }
      }

      if (suppliersRes.data) setSuppliers(suppliersRes.data);
      if (taxRes.data) setTaxPercentage(taxRes.data.tax_percentage);
      
      // Build overrides map with servicos
      if (overridesRes.data) {
        const overridesMap = new Map<string, VidasOverrideData>();
        for (const override of overridesRes.data) {
          overridesMap.set(override.cliente_nome.toLowerCase().trim(), {
            vidas_ativas: override.vidas_ativas,
            servicos: (override.servicos as Record<string, number>) || {},
          });
        }
        setVidasOverrides(overridesMap);
      }
      
      // Build commissions map and partners list
      if (commissionsRes.data && partnersRes.data) {
        const commissionsMap = new Map<string, number>();
        const partnerClientsMap = new Map<string, Set<string>>();
        
        for (const comm of commissionsRes.data) {
          const key = comm.cliente_nome.toLowerCase().trim();
          const existing = commissionsMap.get(key) || 0;
          commissionsMap.set(key, existing + (comm.commission_percentage || 0));
          
          // Track which clients belong to each partner
          if (comm.partner_id) {
            if (!partnerClientsMap.has(comm.partner_id)) {
              partnerClientsMap.set(comm.partner_id, new Set());
            }
            partnerClientsMap.get(comm.partner_id)!.add(key);
          }
        }
        setPartnerCommissions(commissionsMap);
        
        // Build partners list with their clients
        const partnersList: Partner[] = partnersRes.data.map((p: { id: string; name: string }) => ({
          id: p.id,
          name: p.name,
          clients: partnerClientsMap.get(p.id) || new Set(),
        }));
        setPartners(partnersList);
      }
    } catch (error) {
      console.error("Error loading initial data:", error);
    }
    setLoading(false);
  };

  // Calculate previous month (vidas ativas do mÃƒÂªs anterior sÃƒÂ£o faturadas no mÃƒÂªs atual)
  const getPreviousMonth = (month: string): string => {
    const [year, monthNum] = month.split("-").map(Number);
    const prevMonth = monthNum === 1 ? 12 : monthNum - 1;
    const prevYear = monthNum === 1 ? year - 1 : year;
    return `${prevYear}-${String(prevMonth).padStart(2, "0")}`;
  };

  const loadMonthData = async (month: string) => {
    try {
      // Vidas ativas do mÃƒÂªs anterior sÃƒÂ£o faturadas no mÃƒÂªs atual
      const vidasMonth = getPreviousMonth(month);
      
      const [summaryRes, clientsRes, vidasRes] = await Promise.all([
        supabase
          .from("revenue_monthly_summary")
          .select("valor_total_geral")
          .eq("mes_referencia", month)
          .maybeSingle(),
        supabase
          .from("revenue_by_client")
          .select("*")
          .eq("mes_referencia", month)
          .order("valor_total", { ascending: false }),
        // Fetch vidas and servicos from company_lives_monthly for the PREVIOUS month
        supabase
          .from("company_lives_monthly")
          .select("empresa, empresa_grupo, cnpj_key, vidas_ativas, subgrupos, servicos")
          .eq("mes_referencia", vidasMonth),
      ]);

      if (summaryRes.data) {
        setMonthRevenue(summaryRes.data.valor_total_geral || 0);
      }

      if (clientsRes.data) {
        setClientData(clientsRes.data);
      }

      // Build maps for vidas and servicos (with accent normalization)
      if (vidasRes.data) {
        const vidasMap = new Map<string, number>();
        const servicosMap = new Map<string, CompanyServicos>();
        
        for (const row of vidasRes.data) {
          const servicos = (row.servicos as Record<string, number>) || {};
          const totalVidasEmpresa = row.vidas_ativas || 0;
          
          // Map each subgrupo name to its vidas count and servicos (proportionally distributed)
          const subgrupos = row.subgrupos as Record<string, number> | null;
          if (subgrupos && typeof subgrupos === 'object') {
            for (const [subgrupoName, vidasCount] of Object.entries(subgrupos)) {
              const normalizedSubgrupo = removeAccents(subgrupoName.toLowerCase().trim());
              if (normalizedSubgrupo && normalizedSubgrupo !== 'sem subgrupo') {
                const subgrupoVidas = vidasCount || 0;
                vidasMap.set(normalizedSubgrupo, (vidasMap.get(normalizedSubgrupo) || 0) + subgrupoVidas);
                
                // Calculate proportional servicos for this subgroup
                const proportion = totalVidasEmpresa > 0 ? subgrupoVidas / totalVidasEmpresa : 0;
                const proportionalServicos: Record<string, number> = {};
                for (const [key, val] of Object.entries(servicos)) {
                  proportionalServicos[key] = Math.round((val || 0) * proportion);
                }
                
                const existing = servicosMap.get(normalizedSubgrupo);
                if (existing) {
                  existing.vidas_ativas += subgrupoVidas;
                  // Add proportional servicos
                  for (const [key, val] of Object.entries(proportionalServicos)) {
                    existing.servicos[key] = (existing.servicos[key] || 0) + val;
                  }
                } else {
                  servicosMap.set(normalizedSubgrupo, {
                    vidas_ativas: subgrupoVidas,
                    servicos: proportionalServicos,
                  });
                }
              }
            }
          }
          
          // Also map by empresa_grupo for companies without subgrupos
          const groupName = removeAccents((row.empresa_grupo || row.empresa || "").toLowerCase().trim());
          if (groupName) {
            if (!vidasMap.has(groupName)) {
              vidasMap.set(groupName, row.vidas_ativas || 0);
            }
            if (!servicosMap.has(groupName)) {
              servicosMap.set(groupName, {
                vidas_ativas: row.vidas_ativas || 0,
                servicos: servicos,
              });
            }
          }
        }
        
        setVidasData(vidasMap);
        setServicosData(servicosMap);
      } else {
        setVidasData(new Map());
        setServicosData(new Map());
      }
    } catch (error) {
      console.error("Error loading month data:", error);
    }
  };

  // Calculate supplier cost based on service-specific vidas with breakdown
  const calculateSupplierCostWithBreakdown = (
    companyServicos: CompanyServicos | undefined,
    totalVidas: number,
    hasManualOverride: boolean = false
  ): { total: number; breakdown: SupplierCostBreakdown[] } => {
    const breakdown: SupplierCostBreakdown[] = [];
    
    // If manual override, use totalVidas for all suppliers
    if (hasManualOverride || !companyServicos) {
      let total = 0;
      for (const s of suppliers) {
        const cost = s.cost_per_life * totalVidas;
        total += cost;
        if (totalVidas > 0 && s.cost_per_life > 0) {
          breakdown.push({
            supplier_name: s.supplier_name,
            vidas: totalVidas,
            cost_per_life: s.cost_per_life,
            total: cost,
          });
        }
      }
      return { total, breakdown };
    }
    
    let total = 0;
    for (const supplier of suppliers) {
      let vidasForSupplier: number;
      
      if (supplier.service_key === null) {
        // No service_key means use total vidas (e.g., Doc24 telemedicina)
        vidasForSupplier = companyServicos.vidas_ativas || totalVidas;
      } else {
        // Use specific service vidas
        vidasForSupplier = companyServicos.servicos[supplier.service_key] || 0;
      }
      
      const cost = supplier.cost_per_life * vidasForSupplier;
      total += cost;
      
      if (vidasForSupplier > 0 && supplier.cost_per_life > 0) {
        breakdown.push({
          supplier_name: supplier.supplier_name,
          vidas: vidasForSupplier,
          cost_per_life: supplier.cost_per_life,
          total: cost,
        });
      }
    }
    
    return { total, breakdown };
  };

  // Helper to find company servicos by client name
  const findMatchingServicos = (clientName: string): CompanyServicos | undefined => {
    const subgrupo = extractSubgrupo(clientName);
    
    if (servicosData.has(subgrupo)) {
      return servicosData.get(subgrupo);
    }
    
    const normalizedClient = removeAccents(clientName.toLowerCase().trim());
    if (servicosData.has(normalizedClient)) {
      return servicosData.get(normalizedClient);
    }
    
    const firstPart = normalizedClient.split(/[:\-]/)[0].trim();
    if (servicosData.has(firstPart)) {
      return servicosData.get(firstPart);
    }
    
    return undefined;
  };


  // Extract subgrupo from client name (part after ":" or "RH:")
  const extractSubgrupo = (clientName: string): string => {
    // Pattern: "Company Name - RH: SUBGRUPO" or "Company Name: SUBGRUPO"
    const colonIndex = clientName.lastIndexOf(":");
    if (colonIndex !== -1) {
      return removeAccents(clientName.substring(colonIndex + 1).trim().toLowerCase());
    }
    return removeAccents(clientName.toLowerCase().trim());
  };

  // Helper function for matching company names by subgrupo
  const findMatchingVidas = (clientName: string, vidasMap: Map<string, number>): number => {
    // Extract subgrupo from client name (part after ":")
    const subgrupo = extractSubgrupo(clientName);
    
    // Direct match with subgrupo (normalized)
    if (vidasMap.has(subgrupo)) {
      return vidasMap.get(subgrupo) || 0;
    }
    
    // Try normalized full name as fallback
    const normalizedClient = removeAccents(clientName.toLowerCase().trim());
    if (vidasMap.has(normalizedClient)) {
      return vidasMap.get(normalizedClient) || 0;
    }
    
    // Try first part (before ":") as empresa_grupo fallback
    const firstPart = normalizedClient.split(/[:\-]/)[0].trim();
    if (vidasMap.has(firstPart)) {
      return vidasMap.get(firstPart) || 0;
    }
    
    return 0;
  };

  const clientMargins: ClientMargin[] = useMemo(() => {
    return clientData.map((client) => {
      const clientName = client.cliente_nome || "";
      const normalizedClientName = clientName.toLowerCase().trim();
      
      // Check for manual override first
      let vidas = 0;
      let manualServicos: Record<string, number> | undefined;
      const overrideData = vidasOverrides.get(normalizedClientName);
      
      if (overrideData) {
        vidas = overrideData.vidas_ativas;
        // Use manual servicos if defined, otherwise will use vidas for all
        const servicosObj = overrideData.servicos || {};
        if (Object.keys(servicosObj).length > 0) {
          manualServicos = servicosObj;
        }
      } else {
        vidas = findMatchingVidas(clientName, vidasData);
      }
      
      // Get company servicos for supplier cost calculation
      // If manual servicos are defined, create a CompanyServicos object from them
      let companyServicos: CompanyServicos | undefined;
      if (manualServicos) {
        companyServicos = {
          vidas_ativas: vidas,
          servicos: manualServicos,
        };
      } else if (!overrideData) {
        // Only use automatic servicos if there's no manual override
        companyServicos = findMatchingServicos(clientName);
      }
      
      const valorTotal = client.valor_pago || 0;
      
      // Get partner commission percentage for this client
      const commissionPercentage = partnerCommissions.get(normalizedClientName) || 0;
      
      // Calculate supplier cost based on service-specific vidas with breakdown
      // When there's a manual override without specific services, use the manual vidas for ALL suppliers
      const hasManualOverrideWithoutServices = overrideData && !manualServicos;
      const { total: custoFornecedores, breakdown: custoFornecedoresBreakdown } = 
        calculateSupplierCostWithBreakdown(companyServicos, vidas, hasManualOverrideWithoutServices);
      const custoImposto = valorTotal * (taxPercentage / 100);
      const custoComissao = valorTotal * (commissionPercentage / 100);
      const custoTotal = custoFornecedores + custoImposto + custoComissao;
      const lucro = valorTotal - custoTotal;
      const margemPercentual = valorTotal > 0 ? (lucro / valorTotal) * 100 : 0;

      return {
        cliente_nome: clientName,
        valor_total: valorTotal,
        vidas,
        custo_fornecedores: custoFornecedores,
        custo_fornecedores_breakdown: custoFornecedoresBreakdown,
        custo_imposto: custoImposto,
        custo_comissao: custoComissao,
        custo_total: custoTotal,
        lucro,
        margem_percentual: margemPercentual,
      };
    });
  }, [clientData, vidasData, servicosData, vidasOverrides, partnerCommissions, suppliers, taxPercentage]);

  const filteredClients = useMemo(() => {
    let result = clientMargins;
    
    // Apply partner filter
    if (selectedPartner !== "all") {
      const partner = partners.find(p => p.id === selectedPartner);
      if (partner) {
        result = result.filter((c) => 
          partner.clients.has(c.cliente_nome.toLowerCase().trim())
        );
      }
    }
    
    // Apply supplier filter - show clients that have this supplier in their breakdown
    if (selectedSupplier !== "all") {
      result = result.filter((c) => 
        c.custo_fornecedores_breakdown.some(b => b.supplier_name === selectedSupplier)
      );
    }
    
    if (clientSearch) {
      const search = clientSearch.toLowerCase();
      result = result.filter((c) =>
        c.cliente_nome.toLowerCase().includes(search)
      );
    }
    
    // Apply sorting
    result = [...result].sort((a, b) => {
      let aVal: any, bVal: any;
      
      switch (sortColumn) {
        case "cliente_nome":
          aVal = a.cliente_nome.toLowerCase();
          bVal = b.cliente_nome.toLowerCase();
          break;
        case "valor_total":
          aVal = a.valor_total;
          bVal = b.valor_total;
          break;
        case "vidas":
          aVal = a.vidas;
          bVal = b.vidas;
          break;
        case "custo_total":
          aVal = a.custo_total;
          bVal = b.custo_total;
          break;
        case "lucro":
          aVal = a.lucro;
          bVal = b.lucro;
          break;
        case "margem_percentual":
        default:
          aVal = a.margem_percentual;
          bVal = b.margem_percentual;
          break;
      }
      
      if (typeof aVal === "string") {
        return sortDirection === "asc" 
          ? aVal.localeCompare(bVal) 
          : bVal.localeCompare(aVal);
      }
      
      return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
    });
    
    return result;
  }, [clientMargins, clientSearch, sortColumn, sortDirection, selectedPartner, partners, selectedSupplier]);

  const handleSort = (column: string) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortColumn(column);
      setSortDirection("desc");
    }
  };

  const SortIcon = ({ column }: { column: string }) => {
    if (sortColumn !== column) {
      return <ArrowUpDown className="h-3 w-3 ml-1 opacity-50" />;
    }
    return sortDirection === "asc" 
      ? <ArrowUp className="h-3 w-3 ml-1" /> 
      : <ArrowDown className="h-3 w-3 ml-1" />;
  };

  const generalStats = useMemo(() => {
    const totalReceita = clientMargins.reduce((sum, c) => sum + c.valor_total, 0);
    const totalVidas = clientMargins.reduce((sum, c) => sum + c.vidas, 0);
    const totalCustoFornecedores = clientMargins.reduce((sum, c) => sum + c.custo_fornecedores, 0);
    const totalCustoImposto = clientMargins.reduce((sum, c) => sum + c.custo_imposto, 0);
    const totalCustoComissao = clientMargins.reduce((sum, c) => sum + c.custo_comissao, 0);
    const totalCusto = totalCustoFornecedores + totalCustoImposto + totalCustoComissao;
    const totalLucro = totalReceita - totalCusto;
    const margemGeral = totalReceita > 0 ? (totalLucro / totalReceita) * 100 : 0;

    return {
      totalReceita,
      totalVidas,
      totalCustoFornecedores,
      totalCustoImposto,
      totalCustoComissao,
      totalCusto,
      totalLucro,
      margemGeral,
    };
  }, [clientMargins]);

  const topMarginsChart = useMemo(() => {
    return [...clientMargins]
      .filter((c) => c.valor_total > 0)
      .sort((a, b) => b.margem_percentual - a.margem_percentual)
      .slice(0, 10)
      .map((c) => ({
        name: c.cliente_nome.length > 15 
          ? c.cliente_nome.substring(0, 15) + "..." 
          : c.cliente_nome,
        margem: c.margem_percentual,
        lucro: c.lucro,
      }));
  }, [clientMargins]);

  const worstMarginsChart = useMemo(() => {
    return [...clientMargins]
      .filter((c) => c.valor_total > 0)
      .sort((a, b) => a.margem_percentual - b.margem_percentual)
      .slice(0, 10)
      .map((c) => ({
        name: c.cliente_nome.length > 15 
          ? c.cliente_nome.substring(0, 15) + "..." 
          : c.cliente_nome,
        margem: c.margem_percentual,
        lucro: c.lucro,
      }));
  }, [clientMargins]);

  const formatMonthLabel = (month: string) => {
    const [year, monthNum] = month.split("-");
    const monthNames = [
      "Jan", "Fev", "Mar", "Abr", "Mai", "Jun",
      "Jul", "Ago", "Set", "Out", "Nov", "Dez"
    ];
    return `${monthNames[parseInt(monthNum) - 1]}/${year}`;
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-lg md:text-xl font-semibold">Margem e Lucratividade</h2>
          {/* Snapshot Status Badge */}
          {hasSnapshot ? (
            <Badge variant="default" className="bg-blue-600 hover:bg-blue-700 gap-1">
              <CheckCircle2 className="h-3 w-3" />
              Config. Salva
            </Badge>
          ) : (
            <Badge variant="secondary" className="gap-1">
              <AlertCircle className="h-3 w-3" />
              Config. Atual
            </Badge>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-32 sm:w-40">
              <SelectValue placeholder="MÃƒÂªs" />
            </SelectTrigger>
            <SelectContent>
              {months.map((month) => (
                <SelectItem key={month} value={month}>
                  {formatMonthLabel(month)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          {/* Snapshot Actions */}
          <TooltipProvider>
            <UITooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant={hasSnapshot ? "outline" : "default"}
                  onClick={saveMonthlySnapshot}
                  disabled={isSavingSnapshot}
                  className="gap-1"
                >
                  <Save className="h-4 w-4" />
                  <span className="hidden sm:inline">
                    {hasSnapshot ? "Atualizar" : "Salvar"}
                  </span>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>{hasSnapshot ? "Atualizar configuraÃƒÂ§ÃƒÂ£o salva deste mÃƒÂªs" : "Salvar configuraÃƒÂ§ÃƒÂ£o atual para este mÃƒÂªs"}</p>
              </TooltipContent>
            </UITooltip>
          </TooltipProvider>
          
          {hasSnapshot && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button size="sm" variant="outline" className="gap-1 text-destructive hover:text-destructive">
                  <Trash2 className="h-4 w-4" />
                  <span className="hidden sm:inline">Remover</span>
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Remover configuraÃƒÂ§ÃƒÂ£o salva?</AlertDialogTitle>
                  <AlertDialogDescription>
                    O mÃƒÂªs {formatMonthLabel(selectedMonth)} passarÃƒÂ¡ a usar a configuraÃƒÂ§ÃƒÂ£o global atual.
                    Esta aÃƒÂ§ÃƒÂ£o nÃƒÂ£o pode ser desfeita.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={deleteMonthlySnapshot}>
                    Remover
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          
          {partners.length > 0 && (
            <Select value={selectedPartner} onValueChange={setSelectedPartner}>
              <SelectTrigger className="w-32 sm:w-40">
                <SelectValue placeholder="Parceiro" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos parceiros</SelectItem>
                {partners.map((partner) => (
                  <SelectItem key={partner.id} value={partner.id}>
                    {partner.name} ({partner.clients.size})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          
          {suppliers.length > 0 && (
            <Select value={selectedSupplier} onValueChange={setSelectedSupplier}>
              <SelectTrigger className="w-32 sm:w-40">
                <SelectValue placeholder="ServiÃƒÂ§o" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos serviÃƒÂ§os</SelectItem>
                {suppliers.map((supplier) => (
                  <SelectItem key={supplier.id} value={supplier.supplier_name}>
                    {supplier.supplier_name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          
          <MarginConfig onUpdate={loadInitialData} />
          <VidasOverrideManager onUpdate={loadInitialData} />
          <PartnersManager onUpdate={loadInitialData} />
        </div>
      </div>
      
      {/* Snapshot Info Alert */}
      {hasSnapshot && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-sm text-blue-700 dark:text-blue-400">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>
            Este mÃƒÂªs usa configuraÃƒÂ§ÃƒÂ£o salva: <strong>{taxPercentage}% imposto</strong> e <strong>{suppliers.length} fornecedores</strong>.
            AlteraÃƒÂ§ÃƒÂµes na configuraÃƒÂ§ÃƒÂ£o global nÃƒÂ£o afetarÃƒÂ£o este mÃƒÂªs.
          </span>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20">
          <CardContent className="p-3 md:p-4">
            <div className="flex items-center gap-2 mb-1">
              <DollarSign className="h-4 w-4 text-blue-500" />
              <span className="text-xs text-muted-foreground">Receita (Recebido)</span>
            </div>
            <p className="text-base md:text-xl font-bold text-blue-600">
              {formatCurrency(generalStats.totalReceita)}
            </p>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-orange-500/10 to-orange-600/5 border-orange-500/20">
          <CardContent className="p-3 md:p-4">
            <div className="flex items-center gap-2 mb-1">
              <Building2 className="h-4 w-4 text-orange-500" />
              <span className="text-xs text-muted-foreground">Custo Total</span>
            </div>
            <p className="text-base md:text-xl font-bold text-orange-600">
              {formatCurrency(generalStats.totalCusto)}
            </p>
            <p className="text-[10px] md:text-xs text-muted-foreground mt-1">
              Forn: {formatCurrency(generalStats.totalCustoFornecedores)} | Imp: {formatCurrency(generalStats.totalCustoImposto)} | Com: {formatCurrency(generalStats.totalCustoComissao)}
            </p>
          </CardContent>
        </Card>

        <Card className={`bg-gradient-to-br ${generalStats.totalLucro >= 0 ? 'from-blue-500/10 to-blue-600/5 border-blue-500/20' : 'from-red-500/10 to-red-600/5 border-red-500/20'}`}>
          <CardContent className="p-3 md:p-4">
            <div className="flex items-center gap-2 mb-1">
              {generalStats.totalLucro >= 0 ? (
                <TrendingUp className="h-4 w-4 text-blue-500" />
              ) : (
                <TrendingDown className="h-4 w-4 text-red-500" />
              )}
              <span className="text-xs text-muted-foreground">Lucro</span>
            </div>
            <p className={`text-base md:text-xl font-bold ${generalStats.totalLucro >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
              {formatCurrency(generalStats.totalLucro)}
            </p>
          </CardContent>
        </Card>

        <Card className={`bg-gradient-to-br ${generalStats.margemGeral >= 0 ? 'from-blue-500/10 to-blue-600/5 border-blue-500/20' : 'from-red-500/10 to-red-600/5 border-red-500/20'}`}>
          <CardContent className="p-3 md:p-4">
            <div className="flex items-center gap-2 mb-1">
              <Percent className="h-4 w-4 text-blue-500" />
              <span className="text-xs text-muted-foreground">Margem Geral</span>
            </div>
            <p className={`text-base md:text-xl font-bold ${generalStats.margemGeral >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
              {formatPercent(generalStats.margemGeral)}
            </p>
            <p className="text-[10px] md:text-xs text-muted-foreground mt-1">
              {generalStats.totalVidas} vidas
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Top Margins Chart */}
        {topMarginsChart.length > 0 && (
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm md:text-base flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-blue-500" />
                Top 10 Melhores Margens
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-48 md:h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={topMarginsChart} layout="vertical" margin={{ left: 0, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis type="number" fontSize={10} tickFormatter={(v) => `${v.toFixed(0)}%`} />
                    <YAxis type="category" dataKey="name" width={80} fontSize={10} />
                    <Tooltip
                      formatter={(value: number, name: string) => [
                        name === "margem" ? `${value.toFixed(1)}%` : formatCurrency(value),
                        name === "margem" ? "Margem" : "Lucro"
                      ]}
                    />
                    <Bar dataKey="margem" radius={[0, 4, 4, 0]}>
                      {topMarginsChart.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.margem >= 0 ? "hsl(218, 100%, 52%)" : "hsl(0, 84%, 60%)"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Worst Margins Chart */}
        {worstMarginsChart.length > 0 && (
          <Card className="border-red-500/30">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm md:text-base flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-red-500" />
                Top 10 Piores Margens
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-48 md:h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={worstMarginsChart} layout="vertical" margin={{ left: 0, right: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                    <XAxis type="number" fontSize={10} tickFormatter={(v) => `${v.toFixed(0)}%`} />
                    <YAxis type="category" dataKey="name" width={80} fontSize={10} />
                    <Tooltip
                      formatter={(value: number, name: string) => [
                        name === "margem" ? `${value.toFixed(1)}%` : formatCurrency(value),
                        name === "margem" ? "Margem" : "Lucro"
                      ]}
                    />
                    <Bar dataKey="margem" radius={[0, 4, 4, 0]}>
                      {worstMarginsChart.map((entry, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={entry.margem >= 0 ? "hsl(45, 93%, 47%)" : "hsl(0, 84%, 60%)"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Client Search and Options */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar cliente..."
            value={clientSearch}
            onChange={(e) => setClientSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 rounded-md">
          <Switch
            id="show-full-names"
            checked={showFullNames}
            onCheckedChange={setShowFullNames}
          />
          <Label htmlFor="show-full-names" className="text-xs cursor-pointer flex items-center gap-1.5">
            {showFullNames ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            Nome completo
          </Label>
        </div>
      </div>

      {/* Client Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm md:text-base">Margem por Cliente</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead 
                    className="text-xs cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleSort("cliente_nome")}
                  >
                    <span className="flex items-center">Cliente<SortIcon column="cliente_nome" /></span>
                  </TableHead>
                  <TableHead 
                    className="text-xs text-right cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleSort("valor_total")}
                  >
                    <span className="flex items-center justify-end">Recebido<SortIcon column="valor_total" /></span>
                  </TableHead>
                  <TableHead 
                    className="text-xs text-right hidden sm:table-cell cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleSort("vidas")}
                  >
                    <span className="flex items-center justify-end">Vidas<SortIcon column="vidas" /></span>
                  </TableHead>
                  <TableHead 
                    className="text-xs text-right hidden md:table-cell cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleSort("custo_total")}
                  >
                    <span className="flex items-center justify-end">Custo<SortIcon column="custo_total" /></span>
                  </TableHead>
                  <TableHead 
                    className="text-xs text-right cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleSort("lucro")}
                  >
                    <span className="flex items-center justify-end">Lucro<SortIcon column="lucro" /></span>
                  </TableHead>
                  <TableHead 
                    className="text-xs text-right bg-primary/10 font-bold cursor-pointer hover:bg-primary/20 transition-colors"
                    onClick={() => handleSort("margem_percentual")}
                  >
                    <span className="flex items-center justify-end">Margem<SortIcon column="margem_percentual" /></span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredClients.slice(0, 50).map((client, idx) => (
                  <TableRow key={idx}>
                    <TableCell className={`text-xs font-medium ${showFullNames ? 'whitespace-normal break-words' : 'max-w-[120px] truncate'}`}>
                      <TooltipProvider>
                        <UITooltip delayDuration={100}>
                          <TooltipTrigger asChild>
                            <span className={showFullNames ? '' : 'cursor-help'}>
                              {client.cliente_nome}
                            </span>
                          </TooltipTrigger>
                          {!showFullNames && (
                            <TooltipContent side="right">
                              <p className="max-w-[300px]">{client.cliente_nome}</p>
                            </TooltipContent>
                          )}
                        </UITooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell className="text-xs text-right">
                      {formatCurrency(client.valor_total)}
                    </TableCell>
                    <TableCell className="text-xs text-right hidden sm:table-cell">
                      {client.vidas}
                    </TableCell>
                    <TableCell className="text-xs text-right hidden md:table-cell text-red-600">
                      <TooltipProvider>
                        <UITooltip delayDuration={100}>
                          <TooltipTrigger asChild>
                            <span className="cursor-help inline-flex items-center gap-1">
                              {formatCurrency(client.custo_total)}
                              {client.custo_fornecedores_breakdown.length > 0 && (
                                <Info className="h-3 w-3 text-muted-foreground" />
                              )}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="left" className="max-w-xs">
                            <div className="space-y-2 text-xs">
                              <p className="font-semibold border-b pb-1">Breakdown de Custos</p>
                              {client.custo_fornecedores_breakdown.length > 0 ? (
                                <div className="space-y-1">
                                  <p className="font-medium text-muted-foreground">Fornecedores:</p>
                                  {client.custo_fornecedores_breakdown.map((item, i) => (
                                    <div key={i} className="flex justify-between gap-3">
                                      <span>{item.supplier_name}:</span>
                                      <span className="tabular-nums">
                                        {item.vidas} Ãƒâ€” {formatCurrency(item.cost_per_life)} = {formatCurrency(item.total)}
                                      </span>
                                    </div>
                                  ))}
                                  <div className="flex justify-between gap-3 font-medium border-t pt-1 mt-1">
                                    <span>Subtotal Forn:</span>
                                    <span>{formatCurrency(client.custo_fornecedores)}</span>
                                  </div>
                                </div>
                              ) : (
                                <p className="text-muted-foreground">Sem dados de vidas</p>
                              )}
                              <div className="space-y-1 border-t pt-1">
                                <div className="flex justify-between gap-3">
                                  <span>Impostos ({taxPercentage}%):</span>
                                  <span className="tabular-nums">{formatCurrency(client.custo_imposto)}</span>
                                </div>
                                {client.custo_comissao > 0 && (
                                  <div className="flex justify-between gap-3">
                                    <span>ComissÃƒÂµes:</span>
                                    <span className="tabular-nums">{formatCurrency(client.custo_comissao)}</span>
                                  </div>
                                )}
                                <div className="flex justify-between gap-3 font-bold border-t pt-1 mt-1">
                                  <span>Total:</span>
                                  <span>{formatCurrency(client.custo_total)}</span>
                                </div>
                              </div>
                            </div>
                          </TooltipContent>
                        </UITooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell className={`text-xs text-right font-medium ${client.lucro >= 0 ? 'text-blue-600' : 'text-red-600'}`}>
                      {formatCurrency(client.lucro)}
                    </TableCell>
                    <TableCell className={`text-xs text-right font-bold bg-primary/5 ${client.margem_percentual >= 30 ? 'text-blue-600' : client.margem_percentual >= 0 ? 'text-yellow-600' : 'text-red-600'}`}>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] ${
                        client.margem_percentual >= 30 
                          ? 'bg-blue-100 dark:bg-blue-900/30' 
                          : client.margem_percentual >= 0 
                            ? 'bg-yellow-100 dark:bg-yellow-900/30' 
                            : 'bg-red-100 dark:bg-red-900/30'
                      }`}>
                        {client.margem_percentual < 0 && <TrendingDown className="h-3 w-3" />}
                        {client.margem_percentual >= 30 && <TrendingUp className="h-3 w-3" />}
                        {formatPercent(client.margem_percentual)}
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredClients.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      Nenhum cliente encontrado
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
