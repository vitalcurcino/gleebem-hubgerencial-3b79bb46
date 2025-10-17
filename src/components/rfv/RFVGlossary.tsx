import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Clock, Repeat, DollarSign, Info, TrendingUp } from "lucide-react";
import { segmentGlossary } from "@/data/segmentGlossary";

export const RFVGlossary = () => {
  const [showTechnicalModal, setShowTechnicalModal] = useState(false);

  return (
    <>
      <div className="max-w-[1200px] mx-auto space-y-6 mb-8">
        <Card className="rounded-2xl shadow-sm border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-background">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div>
                <CardTitle className="text-2xl flex items-center gap-2">
                  <span className="text-3xl">📘</span>
                  Glossário RFV
                </CardTitle>
                <CardDescription className="mt-2">
                  Entenda os conceitos, segmentos e como interpretar a análise
                </CardDescription>
              </div>
              <Button 
                variant="outline" 
                className="gap-2"
                onClick={() => setShowTechnicalModal(true)}
              >
                <Info className="h-4 w-4" />
                Ver critérios técnicos
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-8 pt-2">
            {/* Bloco 1 - Pilares RFV */}
            <div>
              <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground mb-4">
                Pilares RFV
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card className="border-2 border-blue-200 bg-blue-50/50">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-3">
                      <div className="p-3 bg-blue-100 rounded-xl shrink-0">
                        <Clock className="h-6 w-6 text-blue-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-lg mb-1">Recência (R)</h4>
                        <p className="text-sm text-muted-foreground">
                          Tempo desde a última interação. Score 5 = ≤7 dias, Score 1 = 60+ dias.
                          Clientes recentes têm maior chance de conversão.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-2 border-purple-200 bg-purple-50/50">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-3">
                      <div className="p-3 bg-purple-100 rounded-xl shrink-0">
                        <Repeat className="h-6 w-6 text-purple-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-lg mb-1">Frequência (F)</h4>
                        <p className="text-sm text-muted-foreground">
                          Quantas vezes interagiu no período. Indica nível de engajamento e fidelidade.
                          Score 5 = muito frequente, Score 1 = esporádico.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="border-2 border-emerald-200 bg-emerald-50/50">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-3">
                      <div className="p-3 bg-emerald-100 rounded-xl shrink-0">
                        <DollarSign className="h-6 w-6 text-emerald-600" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-lg mb-1">Valor Monetário (M)</h4>
                        <p className="text-sm text-muted-foreground">
                          Quanto investiu. Identifica clientes de alto LTV.
                          Score 5 = VIP, Score 1 = baixo investimento.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            {/* Bloco 2 - Como funciona a matriz */}
            <div>
              <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground mb-4">
                Como funciona a matriz
              </h3>
              <Card className="border-2">
                <CardContent className="p-6">
                  <div className="space-y-4">
                    <div className="flex items-start gap-4">
                      <div className="p-2 bg-primary/10 rounded-lg shrink-0">
                        <TrendingUp className="h-5 w-5 text-primary" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm leading-relaxed">
                          A matriz RFV organiza clientes em uma grade <strong>5×5</strong>:
                        </p>
                        <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
                          <li className="flex items-start gap-2">
                            <span className="text-primary mt-0.5">→</span>
                            <span><strong>Eixo horizontal (R):</strong> Recência de 1 (mais antigo) a 5 (mais recente)</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="text-primary mt-0.5">↑</span>
                            <span><strong>Eixo vertical (FM):</strong> Score combinado de Frequência + Monetário</span>
                          </li>
                          <li className="flex items-start gap-2">
                            <span className="text-primary mt-0.5">🧮</span>
                            <span><strong>Cálculo FM:</strong> FM = ⌈(F + M) / 2⌉ (arredondamento para cima)</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                    <div className="bg-muted/50 p-4 rounded-lg">
                      <p className="text-xs text-muted-foreground">
                        <strong>Exemplo:</strong> Cliente com R=5, F=4, M=4 → FM = ⌈(4+4)/2⌉ = 4 → posição R5/FM4 (Campeões ou Fiéis)
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Bloco 3 - Segmentos e significados */}
            <div>
              <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground mb-4">
                Segmentos estratégicos
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Object.entries(segmentGlossary).map(([nome, info]) => (
                  <Card key={nome} className={`border-2 ${info.color}`}>
                    <CardContent className="p-4">
                      <div className="flex items-start gap-2 mb-2">
                        <span className="text-2xl shrink-0">{info.emoji}</span>
                        <h4 className="font-semibold text-sm">{nome}</h4>
                      </div>
                      <p className="text-xs mb-3 opacity-90 leading-relaxed">{info.definicao}</p>
                      <div className="text-xs space-y-1">
                        <p className="font-medium">Comportamento:</p>
                        <p className="opacity-80">{info.comportamento}</p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Bloco 4 - Exemplos de interpretação */}
            <div>
              <h3 className="font-semibold text-sm uppercase tracking-wide text-muted-foreground mb-4">
                Exemplos de interpretação
              </h3>
              <Card className="border-2">
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-32">Card (R/FM)</TableHead>
                        <TableHead>Comportamento</TableHead>
                        <TableHead>Ação Sugerida</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      <TableRow>
                        <TableCell><Badge className="bg-emerald-600">R5/FM5</Badge></TableCell>
                        <TableCell className="text-sm">Cliente recente, muito frequente e alto valor</TableCell>
                        <TableCell className="text-sm">Programa VIP, benefícios exclusivos</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell><Badge className="bg-pink-500">R5/FM3</Badge></TableCell>
                        <TableCell className="text-sm">Cliente recente, frequência moderada</TableCell>
                        <TableCell className="text-sm">Aumentar ticket médio com upsell</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell><Badge className="bg-orange-500">R3/FM2</Badge></TableCell>
                        <TableCell className="text-sm">Engajamento médio, valor baixo</TableCell>
                        <TableCell className="text-sm">Incentivos para aumentar frequência</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell><Badge className="bg-red-600">R1/FM5</Badge></TableCell>
                        <TableCell className="text-sm">Inativo há tempo, mas historicamente valioso</TableCell>
                        <TableCell className="text-sm">Campanha urgente de reativação</TableCell>
                      </TableRow>
                      <TableRow>
                        <TableCell><Badge className="bg-zinc-500">R1/FM1</Badge></TableCell>
                        <TableCell className="text-sm">Totalmente inativo, baixo valor</TableCell>
                        <TableCell className="text-sm">Avaliar custo-benefício de manter</TableCell>
                      </TableRow>
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Modal de critérios técnicos */}
      <Dialog open={showTechnicalModal} onOpenChange={setShowTechnicalModal}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">Critérios Técnicos RFV</DialogTitle>
            <DialogDescription>
              Faixas detalhadas e cálculos para cada pilar
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 mt-4">
            {/* Tabela Recência */}
            <div>
              <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                <Clock className="h-5 w-5 text-blue-600" />
                Faixas de Recência (dias)
              </h3>
              <Table className="border rounded-lg">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Score</TableHead>
                    <TableHead>Faixa</TableHead>
                    <TableHead>Interpretação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell><Badge className="bg-emerald-600">5</Badge></TableCell>
                    <TableCell>0-7 dias</TableCell>
                    <TableCell>Muito recente, alta propensão</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-green-500">4</Badge></TableCell>
                    <TableCell>8-14 dias</TableCell>
                    <TableCell>Recente, boa propensão</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-yellow-500">3</Badge></TableCell>
                    <TableCell>15-30 dias</TableCell>
                    <TableCell>Moderado, atenção necessária</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-orange-500">2</Badge></TableCell>
                    <TableCell>31-60 dias</TableCell>
                    <TableCell>Distante, risco de perda</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-red-600">1</Badge></TableCell>
                    <TableCell>60+ dias</TableCell>
                    <TableCell>Inativo, reativação urgente</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>

            {/* Tabela Frequência */}
            <div>
              <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                <Repeat className="h-5 w-5 text-purple-600" />
                Níveis de Frequência
              </h3>
              <Table className="border rounded-lg">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Score</TableHead>
                    <TableHead>Interpretação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell><Badge className="bg-emerald-600">5</Badge></TableCell>
                    <TableCell>Muito alto - Cliente super frequente, excelente fidelidade</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-green-500">4</Badge></TableCell>
                    <TableCell>Alto - Cliente frequente, bom engajamento</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-yellow-500">3</Badge></TableCell>
                    <TableCell>Médio - Cliente ocasional, potencial de crescimento</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-orange-500">2</Badge></TableCell>
                    <TableCell>Baixo - Cliente esporádico, necessita incentivo</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-red-600">1</Badge></TableCell>
                    <TableCell>Muito baixo - Interação mínima</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>

            {/* Tabela Monetário */}
            <div>
              <h3 className="font-semibold text-lg mb-3 flex items-center gap-2">
                <DollarSign className="h-5 w-5 text-emerald-600" />
                Faixas de Valor Monetário
              </h3>
              <Table className="border rounded-lg">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-24">Score</TableHead>
                    <TableHead>Interpretação</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    <TableCell><Badge className="bg-emerald-600">5</Badge></TableCell>
                    <TableCell>Muito alto - Cliente VIP, altíssimo LTV</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-green-500">4</Badge></TableCell>
                    <TableCell>Alto - Cliente valioso, ticket elevado</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-yellow-500">3</Badge></TableCell>
                    <TableCell>Médio - Cliente padrão, ticket moderado</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-orange-500">2</Badge></TableCell>
                    <TableCell>Baixo - Potencial de upsell</TableCell>
                  </TableRow>
                  <TableRow>
                    <TableCell><Badge className="bg-red-600">1</Badge></TableCell>
                    <TableCell>Muito baixo - Investimento mínimo</TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            </div>

            {/* Cálculo FM */}
            <div className="bg-blue-50 p-5 rounded-lg border-2 border-blue-200">
              <h3 className="font-semibold text-lg mb-3">Cálculo do Score FM</h3>
              <p className="text-sm text-muted-foreground mb-3">
                O score FM combina Frequência e Valor Monetário usando a fórmula:
              </p>
              <div className="bg-white p-4 rounded-lg border-2 border-blue-300 font-mono text-center text-xl mb-3">
                FM = ⌈(F + M) / 2⌉
              </div>
              <p className="text-xs text-muted-foreground">
                Onde ⌈ ⌉ representa o arredondamento para cima (ceiling). Exemplos:
              </p>
              <ul className="mt-2 space-y-1 text-sm">
                <li>• F=5, M=5 → FM = ⌈10/2⌉ = 5</li>
                <li>• F=4, M=5 → FM = ⌈9/2⌉ = ⌈4.5⌉ = 5</li>
                <li>• F=3, M=4 → FM = ⌈7/2⌉ = ⌈3.5⌉ = 4</li>
                <li>• F=2, M=1 → FM = ⌈3/2⌉ = ⌈1.5⌉ = 2</li>
              </ul>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};