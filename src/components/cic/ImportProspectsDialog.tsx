import { useState, useRef } from "react";
import { supabase } from "../../integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { useToast } from "../../hooks/use-toast";
import { Upload, FileSpreadsheet, AlertCircle } from "lucide-react";

interface ImportProspectsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

interface ParsedRow {
  empresa: string;
  segmento: string | null;
  endereco: string | null;
  telefone: string | null;
  avaliacao: number | null;
  n_avaliacoes: number | null;
  contato_nome: string | null;
  contato_dia: string | null;
  contato_horario: string | null;
  observacao: string | null;
  site: string | null;
}

// Parse CSV line handling quoted values with commas
const parseCSVLine = (line: string, separator: string): string[] => {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === separator && !inQuotes) {
      result.push(current.trim().replace(/^"|"$/g, ""));
      current = "";
    } else {
      current += char;
    }
  }
  
  // Push the last field
  result.push(current.trim().replace(/^"|"$/g, ""));
  
  return result;
};

export function ImportProspectsDialog({ open, onOpenChange, onSuccess }: ImportProspectsDialogProps) {
  const [batchName, setBatchName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const parseCSV = (content: string): ParsedRow[] => {
    const lines = content.split(/\r?\n/).filter(line => line.trim());
    if (lines.length < 2) return [];

    // Detect separator (comma or semicolon)
    const firstLine = lines[0];
    const separator = firstLine.includes(";") ? ";" : ",";
    
    // Parse header using the proper CSV parser
    const headers = parseCSVLine(firstLine, separator).map(h => h.toLowerCase());
    
    // Map known column names
    const columnMap: Record<string, string> = {
      "empresa": "empresa",
      "segmento": "segmento",
      "endereco": "endereco",
      "endereÃƒÂ§o": "endereco",
      "telefone": "telefone",
      "phone": "telefone",
      "avaliÃƒÂ§ÃƒÂ£o": "avaliacao",
      "avaliacao": "avaliacao",
      "avaliaÃƒÂ§ÃƒÂ£o": "avaliacao",
      "rating": "avaliacao",
      "comentÃƒÂ¡rios": "n_avaliacoes",
      "comentarios": "n_avaliacoes",
      "reviews": "n_avaliacoes",
      "contato": "contato_nome",
      "nome contato": "contato_nome",
      "dia": "contato_dia",
      "horÃƒÂ¡rio": "contato_horario",
      "horario": "contato_horario",
      "observaÃƒÂ§ÃƒÂ£o": "observacao",
      "observacao": "observacao",
      "antendeu": "atendeu",
      "atendeu": "atendeu",
      "site": "site"
    };

    const headerIndices: Record<string, number> = {};
    headers.forEach((h, i) => {
      const mapped = columnMap[h];
      if (mapped) {
        headerIndices[mapped] = i;
      }
    });

    // Parse rows using proper CSV parser
    const rows: ParsedRow[] = [];
    for (let i = 1; i < lines.length; i++) {
      const values = parseCSVLine(lines[i], separator);
      
      const getValue = (key: string): string | null => {
        const idx = headerIndices[key];
        return idx !== undefined ? values[idx] || null : null;
      };

      const empresa = getValue("empresa");
      if (!empresa) continue; // Skip rows without empresa

      // Parse avaliacao (handle comma decimal separator)
      let avaliacao: number | null = null;
      const avaliacaoStr = getValue("avaliacao");
      if (avaliacaoStr) {
        avaliacao = parseFloat(avaliacaoStr.replace(",", "."));
        if (isNaN(avaliacao)) avaliacao = null;
      }

      // Parse n_avaliacoes
      let n_avaliacoes: number | null = null;
      const nAvaliacoesStr = getValue("n_avaliacoes");
      if (nAvaliacoesStr) {
        n_avaliacoes = parseInt(nAvaliacoesStr.replace(/\D/g, ""), 10);
        if (isNaN(n_avaliacoes)) n_avaliacoes = null;
      }

      rows.push({
        empresa,
        segmento: getValue("segmento"),
        endereco: getValue("endereco"),
        telefone: getValue("telefone"),
        avaliacao,
        n_avaliacoes,
        contato_nome: getValue("contato_nome"),
        contato_dia: getValue("contato_dia"),
        contato_horario: getValue("contato_horario"),
        observacao: getValue("observacao"),
        site: getValue("site")
      });
    }

    return rows;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setError(null);
    setFile(selectedFile);

    // Auto-generate batch name from file name
    if (!batchName) {
      const name = selectedFile.name.replace(/\.[^/.]+$/, "").replace(/_/g, " ");
      setBatchName(name);
    }

    try {
      const content = await selectedFile.text();
      const parsed = parseCSV(content);
      
      if (parsed.length === 0) {
        setError("Nenhum dado vÃƒÂ¡lido encontrado no arquivo. Verifique se o CSV possui a coluna 'Empresa'.");
        setParsedData([]);
      } else {
        setParsedData(parsed);
      }
    } catch (err) {
      setError("Erro ao ler o arquivo. Verifique se ÃƒÂ© um arquivo CSV vÃƒÂ¡lido.");
      setParsedData([]);
    }
  };

  const handleImport = async () => {
    if (!batchName || parsedData.length === 0) return;

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("UsuÃƒÂ¡rio nÃƒÂ£o autenticado");

      // Create batch
      const { data: batch, error: batchError } = await supabase
        .from("outbound_batches")
        .insert({
          name: batchName,
          file_name: file?.name,
          total_records: parsedData.length,
          created_by: user.id
        })
        .select()
        .single();

      if (batchError) throw batchError;

      // Insert prospects
      const prospectsToInsert = parsedData.map(row => ({
        ...row,
        batch_id: batch.id,
        created_by: user.id,
        status: "nao_contatado"
      }));

      const { error: prospectsError } = await supabase
        .from("outbound_prospects")
        .insert(prospectsToInsert);

      if (prospectsError) throw prospectsError;

      toast({
        title: "Sucesso!",
        description: `${parsedData.length} prospects importados com sucesso.`
      });

      // Reset and close
      setBatchName("");
      setFile(null);
      setParsedData([]);
      onSuccess();
    } catch (err: any) {
      console.error("Erro ao importar:", err);
      toast({
        title: "Erro",
        description: err.message || "NÃƒÂ£o foi possÃƒÂ­vel importar os prospects.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setBatchName("");
    setFile(null);
    setParsedData([]);
    setError(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="h-5 w-5" />
            Importar Planilha de ProspecÃƒÂ§ÃƒÂ£o
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="batchName">Nome do Lote</Label>
            <Input
              id="batchName"
              placeholder="Ex: Janeiro 2026"
              value={batchName}
              onChange={(e) => setBatchName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label>Arquivo CSV</Label>
            <div 
              className="border-2 border-dashed rounded-lg p-6 text-center cursor-pointer hover:border-primary transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
              />
              {file ? (
                <div className="flex flex-col items-center gap-2">
                  <FileSpreadsheet className="h-10 w-10 text-blue-500" />
                  <p className="font-medium">{file.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {parsedData.length} registros detectados
                  </p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-2">
                  <Upload className="h-10 w-10 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    Arraste seu arquivo CSV aqui ou clique para selecionar
                  </p>
                </div>
              )}
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 p-3 rounded-lg">
              <AlertCircle className="h-4 w-4" />
              {error}
            </div>
          )}

          {parsedData.length > 0 && (
            <div className="bg-muted/50 p-3 rounded-lg">
              <p className="text-sm font-medium mb-2">Preview dos dados:</p>
              <div className="text-sm space-y-1 max-h-[150px] overflow-y-auto">
                {parsedData.slice(0, 5).map((row, i) => (
                  <div key={i} className="flex items-center gap-2 text-xs">
                    <span className="font-medium truncate max-w-[150px]">{row.empresa}</span>
                    {row.telefone && <span className="text-primary font-medium">Ã°Å¸â€œÅ¾ {row.telefone}</span>}
                    {row.segmento && <span className="text-muted-foreground truncate max-w-[100px]">| {row.segmento}</span>}
                  </div>
                ))}
                {parsedData.length > 5 && (
                  <p className="text-muted-foreground">... e mais {parsedData.length - 5} registros</p>
                )}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancelar
          </Button>
          <Button 
            onClick={handleImport}
            disabled={!batchName || parsedData.length === 0 || loading}
          >
            {loading ? "Importando..." : `Importar ${parsedData.length} Prospects`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
