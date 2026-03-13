import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PlanoNavbar() {
  const [open, setOpen] = useState(false);

  const links = [
    { label: "Quando usar", href: "#quando-usar" },
    { label: "Como funciona", href: "#como-funciona" },
    { label: "Planos", href: "#planos" },
    { label: "Para Empresas", href: "#empresas" },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur border-b border-[hsl(214,32%,91%)]">
      <div className="mx-auto max-w-7xl flex items-center justify-between px-4 md:px-8 h-16">
        {/* Logo */}
        <a href="/assinatura/planos" className="text-2xl font-bold text-primary">Gleebem</a>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-8">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="hidden md:block">
          <Button variant="outline" asChild>
            <Link to="/auth">Entrar</Link>
          </Button>
        </div>

        {/* Mobile toggle */}
        <button className="md:hidden p-2" onClick={() => setOpen(!open)}>
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="md:hidden bg-white border-b border-[hsl(214,32%,91%)] px-4 pb-4 space-y-3">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              {l.label}
            </a>
          ))}
          <Button variant="outline" className="w-full" asChild>
            <Link to="/auth">Entrar</Link>
          </Button>
        </div>
      )}
    </nav>
  );
}
