import { useState, useEffect } from "react";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "../ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../ui/table";
import { supabase } from "../../integrations/supabase/client";
import { Search, Download, ChevronLeft, ChevronRight } from "lucide-react";
import { format } from "date-fns";

interface RFVCellDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  r: number;
  fm: number;
  total: number;
}

interface ClientData {
  customer_id: string;
  name: string;
  segment: string;
  r: number;
  f: number;
  m: number;
  valor_total: number | null;
  ultimo_evento: string | null;
}

interface SegmentBreakdown {
  segment: string;
  qtd: number;
}

const segmentsBadges: Record<string, { emoji: string; class: string }> = {
  "Alerta": { emoji: "Ã¢Å¡Â Ã¯Â¸Â", class: "bg-orange-100 text-orange-700" },
  "Alto Risco": { emoji: "Ã°Å¸â€Â¥", class: "bg-red-100 text-red-700" },
  "VIP": { emoji: "Ã°Å¸Ââ€ ", class: "bg-blue-200 text-blue-900" },
  "CampeÃƒÂµes": { emoji: "Ã°Å¸Ââ€ ", class: "bg-blue-200 text-blue-900" },
  "FiÃƒÂ©is": { emoji: "Ã°Å¸â€™Ëœ", class: "bg-pink-100 text-pink-700" },
  "Promissores": { emoji: "Ã°Å¸Å¡â‚¬", class: "bg-blue-100 text-blue-700" },
  "Em Potenciais": { emoji: "Ã°Å¸Å’Å¸", class: "bg-blue-100 text-blue-700" },
  "Novos": { emoji: "Ã°Å¸â€ â€¢", class: "bg-blue-100 text-blue-700" },
  "Hibernando": { emoji: "Ã°Å¸â€™Â¤", class: "bg-zinc-100 text-zinc-700" },
};

export const RFVCellDrawer = ({ open, onOpenChange, r, fm, total }: RFVCellDrawerProps) => {
  const [activeTab, setActiveTab] = useState("clients");
  const [clients, setClients] = useState<ClientData[]>([]);
  const [segmentBreakdown, setSegmentBreakdown] = useState<SegmentBreakdown[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Filters
  const [search, setSearch] = useState("");
  const [selectedSegments, setSelectedSegments] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState("m_desc");
  const [pageSize, setPageSize] = useState(25);
  const [currentPage, setCurrentPage] = useState(0);

  useEffect(() => {
    if (open) {
      loadSegmentBreakdown();
      loadClients();
      setCurrentPage(0);
    }
  }, [open, r, fm]);

  useEffect(() => {
    if (open) {
      loadClients();
    }
  }, [search, selectedSegments, sortBy, pageSize, currentPage]);

  const loadSegmentBreakdown = async () => {
    try {
      const { data, error } = await supabase
        .from('rfv_matrix_segment_breakdown_v1')
        .select('*')
        .eq('r', r)
        .eq('fm', fm)
        .order('qtd', { ascending: false })
        .limit(5);
      
      if (error) throw error;
      setSegmentBreakdown((data as any) || []);
    } catch (error) {
      console.error('Erro ao carregar distribuiÃƒÂ§ÃƒÂ£o:', error);
    }
  };

  const loadClients = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.rpc('rfv_cell_clients', {
        _r: r,
        _fm: fm,
        _search: search || null,
        _segments: selectedSegments.length > 0 ? selectedSegments : null,
        _sort: sortBy,
        _lim: pageSize,
        _off: currentPage * pageSize,
      });
      
      if (error) throw error;
      setClients((data as any) || []);
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
    } finally {
      setLoading(false);
    }
  };

  const exportCSV = () => {
    const headers = ['Cliente', 'Segment', 'R', 'F', 'M', 'Valor', 'ÃƒÅ¡ltimo Evento'];
    const rows = clients.map(c => [
      c.name,
      c.segment,
      c.r,
      c.f,
      c.m,
      c.valor_total?.toFixed(2) || '',
      c.ultimo_evento ? format(new Date(c.ultimo_evento), 'dd/MM/yyyy') : ''
    ]);
    
    const csv = [headers, ...rows].map(row => row.join(';')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `rfv_r${r}_fm${fm}_page${currentPage + 1}.csv`;
    link.click();
  };

  const uniqueSegments = Array.from(new Set(segmentBreakdown.map(s => s.segment)));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="text-xl">
            R{r} Ã¢â‚¬Â¢ FM{fm}
            <span className="text-sm font-normal text-muted-foreground ml-2">
              {total} clientes
            </span>
          </SheetTitle>
          <SheetDescription>
            Detalhes da cÃƒÂ©lula da matriz RFV
          </SheetDescription>
        </SheetHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="clients">Clientes</TabsTrigger>
            <TabsTrigger value="summary">Resumo</TabsTrigger>
          </TabsList>

          <TabsContent value="summary" className="mt-4">
            <div className="space-y-3">
              <h4 className="font-medium text-sm">DistribuiÃƒÂ§ÃƒÂ£o por Segment (Top 5)</h4>
              {segmentBreakdown.map((item) => {
                const badge = segmentsBadges[item.segment] || { emoji: "Ã°Å¸â€œÅ ", class: "bg-gray-100 text-gray-700" };
                const percentage = ((item.qtd / total) * 100).toFixed(1);
                
                return (
                  <div key={item.segment} className="flex items-center justify-between p-3 rounded-lg border">
                    <div className="flex items-center gap-2">
                      <Badge className={badge.class}>
                        {badge.emoji} {item.segment}
                      </Badge>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{item.qtd}</p>
                      <p className="text-xs text-muted-foreground">{percentage}%</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </TabsContent>

          <TabsContent value="clients" className="mt-4 space-y-4">
            {/* Filters */}
            <div className="space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nome..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger>
                    <SelectValue placeholder="Ordenar por" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="m_desc">M (maior)</SelectItem>
                    <SelectItem value="f_desc">F (maior)</SelectItem>
                    <SelectItem value="valor_desc">Valor (maior)</SelectItem>
                    <SelectItem value="name_asc">Nome (A-Z)</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={pageSize.toString()} onValueChange={(v) => setPageSize(Number(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="25">25 por pÃƒÂ¡gina</SelectItem>
                    <SelectItem value="50">50 por pÃƒÂ¡gina</SelectItem>
                    <SelectItem value="100">100 por pÃƒÂ¡gina</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {uniqueSegments.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {uniqueSegments.map(seg => {
                    const isSelected = selectedSegments.includes(seg);
                    const badge = segmentsBadges[seg] || { emoji: "Ã°Å¸â€œÅ ", class: "bg-gray-100 text-gray-700" };
                    
                    return (
                      <Badge
                        key={seg}
                        variant={isSelected ? "default" : "outline"}
                        className={`cursor-pointer ${isSelected ? badge.class : ''}`}
                        onClick={() => {
                          setSelectedSegments(prev =>
                            prev.includes(seg)
                              ? prev.filter(s => s !== seg)
                              : [...prev, seg]
                          );
                        }}
                      >
                        {badge.emoji} {seg}
                      </Badge>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Table */}
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Segment</TableHead>
                    <TableHead className="text-center">R</TableHead>
                    <TableHead className="text-center">F</TableHead>
                    <TableHead className="text-center">M</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        Carregando...
                      </TableCell>
                    </TableRow>
                  ) : clients.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-muted-foreground">
                        Nenhum cliente encontrado
                      </TableCell>
                    </TableRow>
                  ) : (
                    clients.map((client) => {
                      const badge = segmentsBadges[client.segment] || { emoji: "Ã°Å¸â€œÅ ", class: "bg-gray-100 text-gray-700" };
                      
                      return (
                        <TableRow key={client.customer_id}>
                          <TableCell className="font-medium">{client.name}</TableCell>
                          <TableCell>
                            <Badge className={badge.class} variant="outline">
                              {badge.emoji} {client.segment}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">{client.r}</TableCell>
                          <TableCell className="text-center">{client.f}</TableCell>
                          <TableCell className="text-center">{client.m}</TableCell>
                          <TableCell className="text-right">
                            {client.valor_total
                              ? new Intl.NumberFormat('pt-BR', {
                                  style: 'currency',
                                  currency: 'BRL'
                                }).format(client.valor_total)
                              : '-'}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
                disabled={currentPage === 0}
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Anterior
              </Button>
              
              <span className="text-sm text-muted-foreground">
                PÃƒÂ¡gina {currentPage + 1}
              </span>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => p + 1)}
                disabled={clients.length < pageSize}
              >
                PrÃƒÂ³xima
                <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </div>

            {/* Export */}
            <Button
              variant="outline"
              className="w-full"
              onClick={exportCSV}
              disabled={clients.length === 0}
            >
              <Download className="h-4 w-4 mr-2" />
              Exportar CSV (pÃƒÂ¡gina atual)
            </Button>
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
};