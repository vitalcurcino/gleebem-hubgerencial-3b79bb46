import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Users, UserCheck, UserPlus, Package, CalendarClock, Upload, SlidersHorizontal } from "lucide-react";
import { AjustarVidasDialog } from "./AjustarVidasDialog";

interface Props {
  onGoColaboradores: (sub?: string) => void;
}

const MOCK = {
  contratadas: 50,
  ativas: 42,
  plano: "Intermediário",
  precoVida: 49.9,
  proximaCobranca: "15/04/2026",
};

const MOCK_RECENT = [
  { nome: "Ana Souza", cpf: "***.***.***-12", status: "ativo", data: "10/03/2026" },
  { nome: "Bruno Lima", cpf: "***.***.***-34", status: "ativo", data: "08/03/2026" },
  { nome: "Carla Dias", cpf: "***.***.***-56", status: "inativo", data: "05/03/2026" },
  { nome: "Diego Reis", cpf: "***.***.***-78", status: "ativo", data: "01/03/2026" },
  { nome: "Elisa Costa", cpf: "***.***.***-90", status: "ativo", data: "28/02/2026" },
];

export function EmpresaDashboard({ onGoColaboradores }: Props) {
  const [showAjuste, setShowAjuste] = useState(false);
  const disponiveis = MOCK.contratadas - MOCK.ativas;
  const total = MOCK.contratadas * MOCK.precoVida;

  const kpis = [
    { label: "Contratadas", value: MOCK.contratadas, icon: Users, color: "text-primary" },
    { label: "Ativas", value: MOCK.ativas, icon: UserCheck, color: "text-green-600" },
    { label: "Disponíveis", value: disponiveis, icon: UserPlus, color: "text-amber-600" },
    { label: "Plano", value: MOCK.plano, icon: Package, color: "text-violet-600" },
  ];

  return (
    <div className="space-y-6">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <Card key={k.label}>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{k.label}</p>
                  <p className="text-2xl font-bold text-foreground">{k.value}</p>
                </div>
                <k.icon className={`h-8 w-8 ${k.color} opacity-80`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Próxima cobrança */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <CalendarClock className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Próxima cobrança</p>
                <p className="font-semibold text-foreground">{MOCK.proximaCobranca} — R$ {total.toFixed(2).replace(".", ",")}</p>
              </div>
            </div>
            <Badge variant="outline" className="text-muted-foreground">{MOCK.contratadas} vidas × R$ {MOCK.precoVida.toFixed(2).replace(".", ",")}</Badge>
          </div>
        </CardContent>
      </Card>

      {/* Ações */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Button className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2" onClick={() => onGoColaboradores("individual")}>
          <UserPlus className="h-4 w-4" /> Cadastrar colaborador
        </Button>
        <Button variant="outline" className="gap-2" onClick={() => onGoColaboradores("lote")}>
          <Upload className="h-4 w-4" /> Cadastro em lote
        </Button>
        <Button variant="outline" className="gap-2" onClick={() => setShowAjuste(true)}>
          <SlidersHorizontal className="h-4 w-4" /> Ajustar vidas
        </Button>
      </div>

      {/* Últimos colaboradores */}
      <Card>
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-base">Últimos colaboradores</CardTitle>
          <Button variant="link" size="sm" className="text-primary" onClick={() => onGoColaboradores("lista")}>Ver todos</Button>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead className="hidden sm:table-cell">CPF</TableHead>
                <TableHead className="text-center">Status</TableHead>
                <TableHead className="text-right">Data</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {MOCK_RECENT.map((c, i) => (
                <TableRow key={i}>
                  <TableCell className="font-medium">{c.nome}</TableCell>
                  <TableCell className="hidden sm:table-cell text-muted-foreground">{c.cpf}</TableCell>
                  <TableCell className="text-center">
                    <Badge className={c.status === "ativo" ? "bg-green-100 text-green-700 border-green-200" : "bg-red-100 text-red-700 border-red-200"}>
                      {c.status === "ativo" ? "Ativo" : "Inativo"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground">{c.data}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <AjustarVidasDialog open={showAjuste} onOpenChange={setShowAjuste} contratadas={MOCK.contratadas} ativas={MOCK.ativas} precoVida={MOCK.precoVida} />
    </div>
  );
}
