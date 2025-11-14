import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BookOpen, PlayCircle, FileText, ExternalLink } from "lucide-react";

export function TrainingContent() {
  const courses = [
    {
      title: "Fundamentos de Vendas B2B",
      description: "Aprenda as bases para vender serviços corporativos",
      duration: "45 min",
      type: "video",
      icon: PlayCircle,
    },
    {
      title: "Contorno de Objeções Avançado",
      description: "Técnicas comprovadas para lidar com resistências",
      duration: "60 min",
      type: "video",
      icon: PlayCircle,
    },
    {
      title: "Playbook de Vendas",
      description: "Guia completo com scripts e melhores práticas",
      duration: "12 páginas",
      type: "pdf",
      icon: FileText,
    },
  ];

  const scripts = [
    {
      title: "Script de Prospecção",
      description: "Abordagem inicial por telefone/WhatsApp",
      category: "Prospecção",
    },
    {
      title: "Apresentação de Proposta",
      description: "Como estruturar e apresentar a proposta comercial",
      category: "Apresentação",
    },
    {
      title: "Follow-up Pós-Reunião",
      description: "Template de mensagem para manter o lead aquecido",
      category: "Follow-up",
    },
    {
      title: "Fechamento de Contrato",
      description: "Últimos passos para garantir a assinatura",
      category: "Fechamento",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-2">Conteúdos de Treinamento</h2>
        <p className="text-muted-foreground">Materiais para desenvolver suas habilidades de vendas</p>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-primary" />
          Cursos e Vídeos
        </h3>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((course, index) => (
            <Card key={index} className="hover:shadow-md transition-shadow">
              <CardHeader>
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <course.icon className="h-5 w-5 text-primary" />
                  </div>
                  <span className="text-xs text-muted-foreground">{course.duration}</span>
                </div>
                <CardTitle className="text-base">{course.title}</CardTitle>
                <CardDescription className="text-sm">{course.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">
                  <ExternalLink className="mr-2 h-4 w-4" />
                  Acessar
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <FileText className="h-5 w-5 text-primary" />
          Scripts e Templates
        </h3>
        <div className="grid gap-3">
          {scripts.map((script, index) => (
            <Card key={index}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-semibold">{script.title}</h4>
                      <span className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary">
                        {script.category}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{script.description}</p>
                  </div>
                  <Button variant="ghost" size="sm">
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
