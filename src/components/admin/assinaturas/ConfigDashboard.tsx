import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import { toast } from 'sonner';
import { Save, Eye, EyeOff, Copy, Plug, CreditCard, FileDown, Download } from 'lucide-react';

// ── State types ──────────────────────────────────────────────
interface InadimplenciaRules {
  diasRetentativa: number;
  diasNotificacao: number;
  diasAlertaSuspensao: number;
  diasSuspender: number;
  diasCancelar: number;
  maxRetentativas: number;
}

interface Notificacoes {
  emailPagamentoFalhou: boolean;
  whatsappPagamentoFalhou: boolean;
  emailAlertaSuspensao: boolean;
  emailCancelamento: boolean;
  adminAssinanteSuspenso: boolean;
  adminEmpresaInadimplente: boolean;
  emailBoasVindas: boolean;
  whatsappBoasVindas: boolean;
}

interface RegrasNegocio {
  minimoVidasB2B: number;
  carenciaNovos: number;
  carenciaReativacao: number;
  permitirPausa: boolean;
  duracaoPausa: number;
  autoCompraB2C: boolean;
  autoCompraB2B: boolean;
}

// ── Mock recent exports ──────────────────────────────────────
const recentExports = [
  { relatorio: 'Assinantes Ativos', data: '2026-03-18', por: 'admin@gleebem.com', arquivo: 'assinantes_2026-03.csv' },
  { relatorio: 'Receita Mensal', data: '2026-03-15', por: 'admin@gleebem.com', arquivo: 'receita_2026-02.csv' },
  { relatorio: 'Inadimplência', data: '2026-03-10', por: 'admin@gleebem.com', arquivo: 'inadimplencia_2026-03.csv' },
  { relatorio: 'Uso de Cupons', data: '2026-03-05', por: 'financeiro@gleebem.com', arquivo: 'cupons_2026-02.csv' },
];

const reportCards = [
  { key: 'assinantes', title: 'Assinantes Ativos', desc: 'Lista de todos os assinantes ativos com plano e data de adesão.' },
  { key: 'vidas', title: 'Vidas por Empresa', desc: 'Quantidade de vidas por empresa B2B com plano contratado.' },
  { key: 'receita', title: 'Receita Mensal', desc: 'Receita consolidada por plano, tipo e período.' },
  { key: 'movimentacoes', title: 'Movimentações', desc: 'Novos assinantes, cancelamentos e upgrades no período.' },
  { key: 'inadimplencia', title: 'Inadimplência', desc: 'Pendentes e suspensos com valores em risco.' },
  { key: 'cupons', title: 'Uso de Cupons', desc: 'Cupons utilizados e desconto total aplicado.' },
];

// ── Component ────────────────────────────────────────────────
const ConfigDashboard = () => {
  // Card 1
  const [rules, setRules] = useState<InadimplenciaRules>({
    diasRetentativa: 3, diasNotificacao: 3, diasAlertaSuspensao: 7,
    diasSuspender: 10, diasCancelar: 30, maxRetentativas: 3,
  });

  // Card 2
  const [notifs, setNotifs] = useState<Notificacoes>({
    emailPagamentoFalhou: true, whatsappPagamentoFalhou: true,
    emailAlertaSuspensao: true, emailCancelamento: true,
    adminAssinanteSuspenso: true, adminEmpresaInadimplente: true,
    emailBoasVindas: true, whatsappBoasVindas: true,
  });

  // Card 3
  const [negocio, setNegocio] = useState<RegrasNegocio>({
    minimoVidasB2B: 5, carenciaNovos: 0, carenciaReativacao: 0,
    permitirPausa: true, duracaoPausa: 30, autoCompraB2C: true, autoCompraB2B: true,
  });

  // Card 4
  const [tokenVisible, setTokenVisible] = useState(false);
  const mockToken = 'sk_live_aBcDeFgHiJkLmNoPqRsTuVwXyZ1234567890';

  // Card 5
  const [reportFilters, setReportFilters] = useState<Record<string, string>>({});

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copiado!`);
  };

  const handleExportCSV = (reportKey: string, title: string) => {
    const headers = 'Coluna1,Coluna2,Coluna3\n';
    const rows = 'Dado1,Dado2,Dado3\nDado4,Dado5,Dado6\n';
    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const period = reportFilters[reportKey] || '2026-03';
    a.download = `${reportKey}_${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Relatório "${title}" gerado com sucesso.`);
  };

  // ── Helpers ──
  const NumberField = ({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) => (
    <div className="space-y-1.5">
      <Label className="text-[13px]">{label}</Label>
      <Input type="number" min={0} value={value} onChange={e => onChange(Number(e.target.value))} className="h-9" />
    </div>
  );

  const SwitchRow = ({ label, description, checked, onChange }: { label: string; description?: string; checked: boolean; onChange: (v: boolean) => void }) => (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-border/40 last:border-0">
      <div className="space-y-0.5">
        <span className="text-sm font-medium text-foreground">{label}</span>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      <Switch checked={checked} onCheckedChange={onChange} />
    </div>
  );

  const SaveButton = ({ onClick }: { onClick: () => void }) => (
    <Button onClick={onClick} className="gap-1.5 mt-2" size="sm">
      <Save className="h-3.5 w-3.5" /> Salvar
    </Button>
  );

  return (
    <div className="space-y-8">
      {/* ── CARD 1: Regras de Inadimplência ── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Regras de Inadimplência</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <NumberField label="Dias para retentativa" value={rules.diasRetentativa} onChange={v => setRules(p => ({ ...p, diasRetentativa: v }))} />
            <NumberField label="Dias para notificação" value={rules.diasNotificacao} onChange={v => setRules(p => ({ ...p, diasNotificacao: v }))} />
            <NumberField label="Dias alerta suspensão" value={rules.diasAlertaSuspensao} onChange={v => setRules(p => ({ ...p, diasAlertaSuspensao: v }))} />
            <NumberField label="Dias para suspender" value={rules.diasSuspender} onChange={v => setRules(p => ({ ...p, diasSuspender: v }))} />
            <NumberField label="Dias para cancelar" value={rules.diasCancelar} onChange={v => setRules(p => ({ ...p, diasCancelar: v }))} />
            <NumberField label="Máx. retentativas" value={rules.maxRetentativas} onChange={v => setRules(p => ({ ...p, maxRetentativas: v }))} />
          </div>
          <div className="flex items-center justify-between">
            <p className="text-xs text-muted-foreground">Aplica-se a novos ciclos.</p>
            <SaveButton onClick={() => toast.success('Regras de inadimplência salvas.')} />
          </div>
        </CardContent>
      </Card>

      {/* ── CARD 2: Notificações ── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Notificações</CardTitle>
        </CardHeader>
        <CardContent className="space-y-0">
          <SwitchRow label="Email: pagamento falhou" description="Notifica o assinante quando um pagamento falha." checked={notifs.emailPagamentoFalhou} onChange={v => setNotifs(p => ({ ...p, emailPagamentoFalhou: v }))} />
          <SwitchRow label="WhatsApp: pagamento falhou" description="Envia mensagem no WhatsApp ao assinante." checked={notifs.whatsappPagamentoFalhou} onChange={v => setNotifs(p => ({ ...p, whatsappPagamentoFalhou: v }))} />
          <SwitchRow label="Email: alerta suspensão" description="Aviso de suspensão iminente." checked={notifs.emailAlertaSuspensao} onChange={v => setNotifs(p => ({ ...p, emailAlertaSuspensao: v }))} />
          <SwitchRow label="Email: cancelamento" description="Confirmação de cancelamento da assinatura." checked={notifs.emailCancelamento} onChange={v => setNotifs(p => ({ ...p, emailCancelamento: v }))} />
          <SwitchRow label="Admin: assinante suspenso" description="Alerta interno quando um assinante é suspenso." checked={notifs.adminAssinanteSuspenso} onChange={v => setNotifs(p => ({ ...p, adminAssinanteSuspenso: v }))} />
          <SwitchRow label="Admin: empresa inadimplente" description="Alerta interno para empresas com inadimplência." checked={notifs.adminEmpresaInadimplente} onChange={v => setNotifs(p => ({ ...p, adminEmpresaInadimplente: v }))} />
          <SwitchRow label="Email: boas-vindas" description="Email de boas-vindas ao novo assinante." checked={notifs.emailBoasVindas} onChange={v => setNotifs(p => ({ ...p, emailBoasVindas: v }))} />
          <SwitchRow label="WhatsApp: boas-vindas" description="Mensagem de boas-vindas via WhatsApp." checked={notifs.whatsappBoasVindas} onChange={v => setNotifs(p => ({ ...p, whatsappBoasVindas: v }))} />
          <div className="flex justify-end pt-4">
            <SaveButton onClick={() => toast.success('Notificações salvas.')} />
          </div>
        </CardContent>
      </Card>

      {/* ── CARD 3: Regras de Negócio ── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Regras de Negócio</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <NumberField label="Mínimo vidas B2B" value={negocio.minimoVidasB2B} onChange={v => setNegocio(p => ({ ...p, minimoVidasB2B: v }))} />
            <NumberField label="Carência novos (dias)" value={negocio.carenciaNovos} onChange={v => setNegocio(p => ({ ...p, carenciaNovos: v }))} />
            <NumberField label="Carência reativação (dias)" value={negocio.carenciaReativacao} onChange={v => setNegocio(p => ({ ...p, carenciaReativacao: v }))} />
            <NumberField label="Duração pausa (dias)" value={negocio.duracaoPausa} onChange={v => setNegocio(p => ({ ...p, duracaoPausa: v }))} />
          </div>
          <div className="space-y-0 border rounded-lg p-4">
            <SwitchRow label="Permitir pausa" description="Assinantes podem pausar a assinatura temporariamente." checked={negocio.permitirPausa} onChange={v => setNegocio(p => ({ ...p, permitirPausa: v }))} />
            <SwitchRow label="Auto compra B2C" description="Checkout B2C ativado para novos assinantes PF." checked={negocio.autoCompraB2C} onChange={v => setNegocio(p => ({ ...p, autoCompraB2C: v }))} />
            <SwitchRow label="Auto compra B2B" description="Checkout B2B ativado para empresas self-service." checked={negocio.autoCompraB2B} onChange={v => setNegocio(p => ({ ...p, autoCompraB2B: v }))} />
          </div>
          <div className="flex justify-end">
            <SaveButton onClick={() => toast.success('Regras de negócio salvas.')} />
          </div>
        </CardContent>
      </Card>

      {/* ── CARD 4: Integrações ── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Integrações</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Sub-card Gleebem */}
          <div className="border rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Plug className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium text-sm">API Gleebem</span>
              </div>
              <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border-0">Conectado</Badge>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Base URL</Label>
              <Input readOnly value="https://api.gleebem.com/v1" className="h-9 bg-muted/50" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Token</Label>
              <div className="flex gap-2">
                <Input readOnly value={tokenVisible ? mockToken : '••••••••••••••••••••••••••••••'} className="h-9 bg-muted/50 font-mono text-xs" />
                <Button variant="outline" size="sm" className="h-9 px-2.5" onClick={() => setTokenVisible(!tokenVisible)}>
                  {tokenVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </Button>
                <Button variant="outline" size="sm" className="h-9 px-2.5" onClick={() => handleCopy(mockToken, 'Token')}>
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => toast.success('Conexão com API Gleebem testada com sucesso.')}>
              Testar conexão
            </Button>
          </div>

          {/* Sub-card Gateway */}
          <div className="border rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-muted-foreground" />
                <span className="font-medium text-sm">Gateway de Pagamento</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline">Stripe</Badge>
                <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border-0">Ativo</Badge>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Webhook URL</Label>
              <div className="flex gap-2">
                <Input readOnly value="https://api.gleebem.com/webhooks/stripe" className="h-9 bg-muted/50 font-mono text-xs" />
                <Button variant="outline" size="sm" className="h-9 px-2.5" onClick={() => handleCopy('https://api.gleebem.com/webhooks/stripe', 'Webhook URL')}>
                  <Copy className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={() => toast.success('Webhook Stripe testado com sucesso.')}>
              Testar webhook
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ── CARD 5: Relatórios ── */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Relatórios</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reportCards.map(r => (
              <div key={r.key} className="border rounded-lg p-4 space-y-3">
                <div>
                  <span className="text-sm font-semibold text-foreground">{r.title}</span>
                  <p className="text-xs text-muted-foreground mt-0.5">{r.desc}</p>
                </div>
                <div className="flex items-end gap-2">
                  <div className="flex-1 space-y-1">
                    <Label className="text-xs text-muted-foreground">Período</Label>
                    <Input
                      type="month"
                      value={reportFilters[r.key] || '2026-03'}
                      onChange={e => setReportFilters(p => ({ ...p, [r.key]: e.target.value }))}
                      className="h-9"
                    />
                  </div>
                  <Button size="sm" className="gap-1.5 h-9" onClick={() => handleExportCSV(r.key, r.title)}>
                    <FileDown className="h-3.5 w-3.5" /> Gerar CSV
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {/* Recent exports */}
          <div className="space-y-3">
            <span className="text-sm font-semibold text-foreground">Exportações recentes</span>
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Relatório</TableHead>
                    <TableHead>Data</TableHead>
                    <TableHead>Por</TableHead>
                    <TableHead className="text-right">Download</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentExports.map((exp, i) => (
                    <TableRow key={i}>
                      <TableCell className="font-medium text-sm">{exp.relatorio}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{exp.data}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{exp.por}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" className="h-8 gap-1 text-primary" onClick={() => toast.success(`Download de ${exp.arquivo} iniciado.`)}>
                          <Download className="h-3.5 w-3.5" /> {exp.arquivo}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ConfigDashboard;
