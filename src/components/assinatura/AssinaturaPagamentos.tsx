import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CreditCard, AlertTriangle, FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "@/hooks/use-toast";

interface Props {
  onChangeTab: (tab: string) => void;
}

const MOCK_PAYMENT_METHOD = {
  type: "card" as "card" | "pix",
  brand: "Visa",
  last4: "4242",
};

const MOCK_PENDING = false;

const MOCK_HISTORY = [
  { id: "1", date: "15/03/2026", description: "Assinatura Intermediário — Mar/2026", amount: 49.9, status: "paid" as const, nfUrl: "#" },
  { id: "2", date: "15/02/2026", description: "Assinatura Intermediário — Fev/2026", amount: 49.9, status: "paid" as const, nfUrl: "#" },
  { id: "3", date: "15/01/2026", description: "Assinatura Intermediário — Jan/2026", amount: 49.9, status: "paid" as const, nfUrl: "#" },
  { id: "4", date: "15/12/2025", description: "Assinatura Intermediário — Dez/2025", amount: 49.9, status: "failed" as const, nfUrl: null },
  { id: "5", date: "15/11/2025", description: "Assinatura Intermediário — Nov/2025", amount: 49.9, status: "paid" as const, nfUrl: "#" },
  { id: "6", date: "15/10/2025", description: "Assinatura Intermediário — Out/2025", amount: 49.9, status: "paid" as const, nfUrl: "#" },
  { id: "7", date: "15/09/2025", description: "Assinatura Intermediário — Set/2025", amount: 49.9, status: "pending" as const, nfUrl: null },
  { id: "8", date: "15/08/2025", description: "Assinatura Intermediário — Ago/2025", amount: 49.9, status: "paid" as const, nfUrl: "#" },
];

const PAGE_SIZE = 5;

const statusBadge: Record<string, { label: string; className: string }> = {
  paid: { label: "Pago", className: "bg-green-100 text-green-700 border-green-200" },
  failed: { label: "Falhou", className: "bg-red-100 text-red-700 border-red-200" },
  pending: { label: "Pendente", className: "bg-amber-100 text-amber-700 border-amber-200" },
};

export function AssinaturaPagamentos({ onChangeTab }: Props) {
  const [subTab, setSubTab] = useState("metodo");
  const [editing, setEditing] = useState(false);
  const [page, setPage] = useState(0);

  const totalPages = Math.ceil(MOCK_HISTORY.length / PAGE_SIZE);
  const paged = MOCK_HISTORY.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const handleSaveCard = () => {
    toast({ title: "Cartão atualizado", description: "Seu método de pagamento foi salvo com sucesso." });
    setEditing(false);
  };

  return (
    <div className="space-y-6">
      <Tabs value={subTab} onValueChange={setSubTab}>
        <TabsList>
          <TabsTrigger value="metodo">Método</TabsTrigger>
          <TabsTrigger value="historico">Histórico</TabsTrigger>
        </TabsList>

        {/* === Método === */}
        <TabsContent value="metodo" className="space-y-4 mt-4">
          {MOCK_PENDING && (
            <Alert className="border-amber-300 bg-amber-50 text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <AlertDescription>Cobrança pendente. A tentativa automática será feita ao salvar um novo cartão.</AlertDescription>
            </Alert>
          )}

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Método de pagamento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {!editing ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-14 items-center justify-center rounded-md border bg-muted">
                      <CreditCard className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">
                        {MOCK_PAYMENT_METHOD.type === "card"
                          ? `${MOCK_PAYMENT_METHOD.brand} final ${MOCK_PAYMENT_METHOD.last4}`
                          : "PIX"}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {MOCK_PAYMENT_METHOD.type === "card" ? "Cartão de crédito" : "Pagamento instantâneo"}
                      </p>
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
                    Trocar cartão
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="sm:col-span-2">
                      <Label>Número do cartão</Label>
                      <Input placeholder="0000 0000 0000 0000" maxLength={19} />
                    </div>
                    <div className="sm:col-span-2">
                      <Label>Nome no cartão</Label>
                      <Input placeholder="Como está impresso no cartão" />
                    </div>
                    <div>
                      <Label>Validade</Label>
                      <Input placeholder="MM/AA" maxLength={5} />
                    </div>
                    <div>
                      <Label>CVV</Label>
                      <Input placeholder="123" maxLength={4} type="password" />
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Button onClick={handleSaveCard}>Salvar</Button>
                    <Button variant="ghost" onClick={() => setEditing(false)}>Cancelar</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* === Histórico === */}
        <TabsContent value="historico" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Histórico de pagamentos</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Data</TableHead>
                    <TableHead className="hidden sm:table-cell">Descrição</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-center">NF</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paged.map((row) => {
                    const st = statusBadge[row.status];
                    return (
                      <TableRow key={row.id}>
                        <TableCell className="font-medium">{row.date}</TableCell>
                        <TableCell className="hidden sm:table-cell text-muted-foreground">{row.description}</TableCell>
                        <TableCell className="text-right">R$ {row.amount.toFixed(2).replace(".", ",")}</TableCell>
                        <TableCell className="text-center">
                          <Badge className={st.className}>{st.label}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
                          {row.nfUrl ? (
                            <a href={row.nfUrl} className="text-primary hover:underline inline-flex items-center gap-1 text-sm">
                              <FileText className="h-3.5 w-3.5" /> Ver
                            </a>
                          ) : (
                            <span className="text-muted-foreground text-sm">—</span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t mt-4">
                  <p className="text-sm text-muted-foreground">
                    Página {page + 1} de {totalPages}
                  </p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="icon" disabled={page === 0} onClick={() => setPage(p => p - 1)}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="icon" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
