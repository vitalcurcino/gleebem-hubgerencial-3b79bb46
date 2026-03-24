import { useRef, useState, type ChangeEvent } from "react";
import {
  FileImage,
  FileSpreadsheet,
  FileText,
  ImageIcon,
  Upload,
} from "lucide-react";
import { Button } from "../../ui/button";
import { useToast } from "../../../hooks/use-toast";
import type { DealFile } from "../../../types/deal";
import type { DealTabProps } from "../deal-tab-types";
import { formatDateTime, formatFileSize, getFileTypeLabel } from "../deal-utils";

const getFileIcon = (file: DealFile) => {
  if (file.type.includes("image")) return ImageIcon;
  if (file.name.endsWith(".xlsx") || file.name.endsWith(".xls")) return FileSpreadsheet;
  if (file.name.endsWith(".pdf")) return FileText;
  return FileImage;
};

const FilesTab = ({ files, onAddFiles }: DealTabProps) => {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    if (!event.target.files?.length) return;

    try {
      setUploading(true);
      await onAddFiles(event.target.files);
      toast({
        title: "Arquivos enviados",
        description: "Os anexos foram adicionados ao deal.",
      });
    } catch {
      toast({
        title: "Falha no upload",
        description: "Não foi possível anexar os arquivos.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Arquivos</h2>
          <p className="text-sm text-slate-500">Anexos gerais da negociação.</p>
        </div>
        <Button variant="outline" onClick={() => inputRef.current?.click()}>
          <Upload className="h-4 w-4" />
          {uploading ? "Enviando..." : "Fazer upload"}
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          className="hidden"
          onChange={handleUpload}
        />
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {files.map((file) => {
          const Icon = getFileIcon(file);

          return (
            <button
              key={file.id}
              type="button"
              onClick={() => window.open(file.url, "_blank", "noopener,noreferrer")}
              className="rounded-3xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-slate-300 hover:shadow-md"
            >
              <div className="flex items-center justify-between">
                <div className="rounded-2xl bg-slate-100 p-3 text-slate-700">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {getFileTypeLabel(file)}
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">{file.name}</h3>
              <p className="mt-2 text-sm text-slate-500">
                {formatFileSize(file.size)} · {formatDateTime(file.uploadedAt)}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default FilesTab;
