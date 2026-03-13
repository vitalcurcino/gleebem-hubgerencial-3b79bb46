import { useState, useEffect, useRef, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";
import { Search, Download, Upload, FileDown, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { formatCPF, isValidCPF, formatDate, isValidDate, formatPhone, onlyDigits } from "@/lib/validations";
import { toast } from "sonner";

interface Props {
  initialSubTab?: string;
}

interface Colab {
  id: string; nome: string; cpf: string; status: "ativo" | "inativo"; data: string; sexo: string; email: string; telefone: string;
}

const MOCK_CONTRATADAS = 50;
const MOCK_ATIVAS = 42;

function generateMock(): Colab[] {
  const nomes = ["Ana Souza","Bruno Lima","Carla Dias","Diego Reis","Elisa Costa","Fábio Nunes","Gisele Alves","Hugo Martins","Isabela Rocha","João Prado","Karen Melo","Lucas Teixeira","Marina Santos","Nelson Ferreira","Olívia Barros","Paulo Ribeiro","Queila Monteiro","Rafael Cunha","Sandra Lopes","Thiago Moreira"];
  return nomes.map((nome, i) => ({
    id: String(i + 1),
    nome,
    cpf: `${String(100 + i).padStart(3, "0")}.${String(200 + i).padStart(3, "0")}.${String(300 + i).padStart(3, "0")}-${String((i * 7) % 100).padStart(2, "0")}`,
    status: i < 17 ? "ativo" : "inativo",
    data: `${String((i % 28) + 1).padStart(2, "0")}/03/2026`,
    sexo: i % 2 === 0 ? "F" : "M",
    email: `${nome.split(" ")[0].toLowerCase()}@empresa.com`,
    telefone: `11 9${String(8000 + i * 111).slice(0, 4)}-${String(1000 + i * 37).slice(0, 4)}`,
  }));
}

const PAGE_SIZE = 8;

const CSV_COLUMNS = "nome,sobrenome,cpf,data_nascimento,genero,email,telefone";
const CSV_EXAMPLE = "Maria,Silva,12345678900,15/03/1990,F,maria@email.com,11999990000";

interface CsvRow { line: number; raw: string; nome: string; sobrenome: string; cpf: string; nascimento: string; genero: string; email: string; telefone: string; errors: string[]; }

function parseCsvRows(text: string): CsvRow[] {
  const lines = text.split(/\r?\n/).filter(Boolean);
  const start = lines[0]?.toLowerCase().includes("nome") ? 1 : 0;
  return lines.slice(start).map((raw, idx) => {
    const cols = raw.split(",").map(c => c.trim());
    const errors: string[] = [];
    const [nome = "", sobrenome = "", cpf = "", nascimento = "", genero = "", email = "", telefone = ""] = cols;
    if (!nome) errors.push("Nome vazio");
    if (!sobrenome) errors.push("Sobrenome vazio");
    const cpfDigits = onlyDigits(cpf);
    if (cpfDigits.length !== 11) errors.push("CPF inválido");
    else if (!isValidCPF(cpfDigits)) errors.push("CPF inválido");
    if (nascimento && !isValidDate(nascimento.replace(/\D/g, "").length === 8 ? nascimento : "")) {
      const d = onlyDigits(nascimento);
      if (d.length !== 8) errors.push("Data inválida");
      else if (!isValidDate(nascimento)) errors.push("Data inválida");
    }
    if (genero && !["M", "F", "m", "f"].includes(genero)) errors.push("Gênero deve ser M ou F");
    return { line: idx + start + 1, raw, nome, sobrenome, cpf, nascimento, genero: genero.toUpperCase(), email, telefone, errors };
  });
}

export function EmpresaColaboradores({ initialSubTab }: Props) {
  const [colabs] = useState<Colab[]>(generateMock);
  const [subTab, setSubTab] = useState(initialSubTab || "lista");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("todos");
  const [page, setPage] = useState(0);

  // individual form
  const [formNome, setFormNome] = useState("");
  const [formCpf, setFormCpf] = useState("");
  const [formNasc, setFormNasc] = useState("");
  const [formSexo, setFormSexo] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formTel, setFormTel] = useState("");

  // lote
  const [csvRows, setCsvRows] = useState<CsvRow[] | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadResult, setUploadResult] = useState<{ ok: number; fail: number } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (initialSubTab) setSubTab(initialSubTab); }, [initialSubTab]);

  // List logic
  const filtered = useMemo(() => {
    let list = colabs;
    if (filter !== "todos") list = list.filter(c => c.status === filter);
    if (search) {
      const s = search.toLowerCase();
      list = list.filter(c => c.nome.toLowerCase().includes(s) || c.cpf.includes(s));
    }
    return list;
  }, [colabs, filter, search]);

  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);
  const paged = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  const handleExportCsv = () => {
    const header = "Nome,CPF,Status,Data,Sexo,Email,Telefone\n";
    const body = filtered.map(c => `${c.nome},${c.cpf},${c.status},${c.data},${c.sexo},${c.email},${c.telefone}`).join("\n");
    const blob = new Blob([header + body], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "colaboradores.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const handleToggleStatus = (id: string) => {
    const c = colabs.find(x => x.id === id);
    if (!c) return;
    if (c.status === "inativo" && MOCK_ATIVAS >= MOCK_CONTRATADAS) {
      toast.error("Sem vidas disponíveis para reativar.");
      return;
    }
    toast.success(c.status === "ativo" ? `${c.nome} desativado(a).` : `${c.nome} reativado(a).`);
  };

  // Individual form
  const disponiveis = MOCK_CONTRATADAS - MOCK_ATIVAS;
  const formBlocked = disponiveis <= 0;

  const handleCadastroIndividual = () => {
    if (!formNome || !isValidCPF(formCpf) || !formSexo) {
      toast.error("Preencha todos os campos obrigatórios corretamente.");
      return;
    }
    toast.success(`${formNome} cadastrado(a) com sucesso!`);
    setFormNome(""); setFormCpf(""); setFormNasc(""); setFormSexo(""); setFormEmail(""); setFormTel("");
  };

  // Lote
  const handleDownloadModel = () => {
    const blob = new Blob([CSV_COLUMNS + "\n" + CSV_EXAMPLE + "\n"], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "modelo_colaboradores.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileSelect = (file: File) => {
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast.error("Apenas arquivos .csv são aceitos.");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setCsvRows(parseCsvRows(text));
      setUploadResult(null);
      setUploadProgress(0);
    };
    reader.readAsText(file);
  };

  const validRows = csvRows?.filter(r => r.errors.length === 0) || [];
  const invalidRows = csvRows?.filter(r => r.errors.length > 0) || [];

  const handleCadastroLote = () => {
    if (!validRows.length) return;
    setUploading(true);
    setUploadProgress(0);
    let p = 0;
    const interval = setInterval(() => {
      p += 10 + Math.random() * 15;
      if (p >= 100) {
        p = 100;
        clearInterval(interval);
        setUploading(false);
        setUploadResult({ ok: validRows.length, fail: invalidRows.length });
        toast.success(`${validRows.length} colaborador(es) cadastrado(s)!`);
      }
      setUploadProgress(Math.min(p, 100));
    }, 200);
  };

  return (
    <div className="space-y-6">
      <Tabs value={subTab} onValueChange={setSubTab}>
        <TabsList>
          <TabsTrigger value="lista">Lista</TabsTrigger>
          <TabsTrigger value="individual">Cadastro Individual</TabsTrigger>
          <TabsTrigger value="lote">Cadastro em Lote</TabsTrigger>
        </TabsList>

        {/* ═══ LISTA ═══ */}
        <TabsContent value="lista" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <CardTitle className="text-base">Colaboradores ({filtered.length})</CardTitle>
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Buscar nome ou CPF…" className="pl-9 h-9 w-56" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} />
                  </div>
                  <Select value={filter} onValueChange={v => { setFilter(v); setPage(0); }}>
                    <SelectTrigger className="w-32 h-9"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos</SelectItem>
                      <SelectItem value="ativo">Ativos</SelectItem>
                      <SelectItem value="inativo">Inativos</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm" className="gap-1" onClick={handleExportCsv}>
                    <Download className="h-3.5 w-3.5" /> CSV
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nome</TableHead>
                    <TableHead className="hidden sm:table-cell">CPF</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="hidden md:table-cell">Data</TableHead>
                    <TableHead className="text-center">Ação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paged.map(c => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">{c.nome}</TableCell>
                      <TableCell className="hidden sm:table-cell text-muted-foreground">{`***.***.*${c.cpf.slice(-5)}`}</TableCell>
                      <TableCell className="text-center">
                        <Badge className={c.status === "ativo" ? "bg-green-100 text-green-700 border-green-200" : "bg-red-100 text-red-700 border-red-200"}>
                          {c.status === "ativo" ? "Ativo" : "Inativo"}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden md:table-cell text-muted-foreground">{c.data}</TableCell>
                      <TableCell className="text-center">
                        <Button variant="ghost" size="sm" onClick={() => handleToggleStatus(c.id)}>
                          {c.status === "ativo" ? "Desativar" : "Reativar"}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {totalPages > 1 && (
                <div className="flex items-center justify-between pt-4 border-t mt-4">
                  <p className="text-sm text-muted-foreground">Página {page + 1} de {totalPages}</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(p => p - 1)}>Anterior</Button>
                    <Button variant="outline" size="sm" disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>Próxima</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ═══ CADASTRO INDIVIDUAL ═══ */}
        <TabsContent value="individual" className="space-y-4 mt-4">
          <Badge variant="outline" className={`text-sm px-3 py-1 ${disponiveis > 0 ? "border-green-300 text-green-700 bg-green-50" : "border-red-300 text-red-700 bg-red-50"}`}>
            {disponiveis} vidas disponíveis de {MOCK_CONTRATADAS}
          </Badge>

          {formBlocked && (
            <Alert className="border-red-200 bg-red-50 text-red-900">
              <AlertTriangle className="h-4 w-4 text-red-600" />
              <AlertDescription>Sem vidas disponíveis. <strong>Ajuste a quantidade</strong> de vidas contratadas para continuar.</AlertDescription>
            </Alert>
          )}

          <Card>
            <CardContent className="pt-6">
              <fieldset disabled={formBlocked} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label>Nome completo *</Label>
                    <Input value={formNome} onChange={e => setFormNome(e.target.value)} placeholder="Nome do colaborador" />
                  </div>
                  <div>
                    <Label>CPF *</Label>
                    <Input value={formCpf} onChange={e => setFormCpf(formatCPF(e.target.value))} placeholder="000.000.000-00" maxLength={14} />
                  </div>
                  <div>
                    <Label>Data de nascimento</Label>
                    <Input value={formNasc} onChange={e => setFormNasc(formatDate(e.target.value))} placeholder="DD/MM/AAAA" maxLength={10} />
                  </div>
                  <div>
                    <Label>Sexo *</Label>
                    <Select value={formSexo} onValueChange={setFormSexo}>
                      <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="M">Masculino</SelectItem>
                        <SelectItem value="F">Feminino</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>E-mail <span className="text-muted-foreground">(opcional)</span></Label>
                    <Input type="email" value={formEmail} onChange={e => setFormEmail(e.target.value)} placeholder="email@exemplo.com" />
                  </div>
                  <div>
                    <Label>Telefone</Label>
                    <Input value={formTel} onChange={e => setFormTel(formatPhone(e.target.value))} placeholder="00 00000-0000" maxLength={13} />
                  </div>
                </div>
                <Button className="bg-primary hover:bg-primary/90 text-primary-foreground" onClick={handleCadastroIndividual}>
                  Cadastrar
                </Button>
              </fieldset>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ═══ CADASTRO EM LOTE ═══ */}
        <TabsContent value="lote" className="space-y-4 mt-4">
          <div className="flex items-center gap-3 flex-wrap">
            <Button variant="outline" size="sm" className="gap-1" onClick={handleDownloadModel}>
              <FileDown className="h-3.5 w-3.5" /> Baixar modelo CSV
            </Button>
            <p className="text-sm text-muted-foreground">Colunas: {CSV_COLUMNS}</p>
          </div>

          {/* Drop zone */}
          <Card
            className={`border-2 border-dashed transition-colors cursor-pointer ${dragOver ? "border-primary bg-primary/5" : "border-border"}`}
            onClick={() => fileRef.current?.click()}
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFileSelect(f); }}
          >
            <CardContent className="pt-6 flex flex-col items-center gap-2 py-10">
              <Upload className="h-8 w-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Arraste um arquivo .csv ou clique para selecionar</p>
              <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) handleFileSelect(f); }} />
            </CardContent>
          </Card>

          {/* Preview */}
          {csvRows && !uploadResult && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base">
                  Preview — {validRows.length} válida(s), {invalidRows.length} com erro
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="max-h-64 overflow-y-auto space-y-1">
                  {csvRows.map((r, i) => (
                    <div key={i} className={`flex items-start gap-2 rounded-md px-3 py-2 text-sm ${r.errors.length ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800"}`}>
                      {r.errors.length ? <XCircle className="h-4 w-4 mt-0.5 shrink-0 text-red-500" /> : <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-green-500" />}
                      <div>
                        <span className="font-medium">Linha {r.line}:</span> {r.nome} {r.sobrenome}
                        {r.errors.length > 0 && <span className="ml-2 text-xs">({r.errors.join(", ")})</span>}
                      </div>
                    </div>
                  ))}
                </div>

                {uploading && <Progress value={uploadProgress} className="h-2" />}

                <Button
                  className="bg-primary hover:bg-primary/90 text-primary-foreground"
                  disabled={!validRows.length || uploading}
                  onClick={handleCadastroLote}
                >
                  {uploading ? "Cadastrando…" : `Cadastrar ${validRows.length} colaborador(es)`}
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Resultado */}
          {uploadResult && (
            <Card>
              <CardContent className="pt-6 space-y-3">
                <div className="flex items-center gap-2 text-green-700">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="font-semibold">{uploadResult.ok} colaborador(es) cadastrado(s) com sucesso</span>
                </div>
                {uploadResult.fail > 0 && (
                  <div className="flex items-center gap-2 text-red-700">
                    <XCircle className="h-5 w-5" />
                    <span>{uploadResult.fail} linha(s) com erro — não cadastrada(s)</span>
                  </div>
                )}
                <Button variant="outline" onClick={() => { setCsvRows(null); setUploadResult(null); }}>
                  Novo upload
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
