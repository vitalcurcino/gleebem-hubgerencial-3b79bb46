export function PlanoFooter() {
  return (
    <footer className="bg-foreground text-primary-foreground py-12 px-4 md:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col md:flex-row justify-between gap-8">
          <div>
            <span className="text-2xl font-bold">Gleebem</span>
            <p className="mt-2 text-sm text-primary-foreground/70 max-w-xs">
              Saúde acessível e digital para você, sua família e sua empresa.
            </p>
          </div>

          <div className="flex flex-col gap-2 text-sm">
            <span className="font-semibold mb-1">Central de Atendimento</span>
            <span className="text-primary-foreground/70">atendimento@gleebem.com.br</span>
          </div>

          <div className="flex flex-col gap-2 text-sm">
            <span className="font-semibold mb-1">Links</span>
            <a href="#" className="text-primary-foreground/70 hover:text-primary-foreground transition-colors">
              Termos de Uso
            </a>
            <a href="#" className="text-primary-foreground/70 hover:text-primary-foreground transition-colors">
              Política de Privacidade
            </a>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-primary-foreground/20 text-center text-xs text-primary-foreground/50">
          © Gleebem {new Date().getFullYear()}. Todos os direitos reservados.
        </div>
      </div>
    </footer>
  );
}
