import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../integrations/supabase/client";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { toast } from "sonner";
import { BrandLogo } from "../components/BrandLogo";
import { Building2 } from "lucide-react";

const PartnerLogin = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        // Check if user is a partner
        const { data: roles } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", session.user.id);
        
        const isPartner = roles?.some(r => r.role === "partner");
        if (isPartner) {
          navigate("/partner/dashboard");
        } else {
          navigate("/");
        }
      }
    };
    checkUser();
  }, [navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      // Check if user has partner role
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id);

      const isPartner = roles?.some(r => r.role === "partner");
      const isAdmin = roles?.some(r => r.role === "admin");
      const isColaborador = roles?.some(r => r.role === "colaborador");

      if (isPartner) {
        toast.success("Bem-vindo ao Portal do Parceiro!");
        navigate("/partner/dashboard");
      } else if (isAdmin || isColaborador) {
        toast.success("Login realizado! Redirecionando para o hub...");
        navigate("/");
      } else {
        toast.error("Sua conta nÃƒÂ£o tem acesso ao Portal do Parceiro.");
        await supabase.auth.signOut();
      }
    } catch (error: any) {
      toast.error(error.message || "Erro ao fazer login");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-4">
          <div className="flex justify-center">
            <BrandLogo variant="light" />
          </div>
          <div className="text-center space-y-1">
            <div className="flex items-center justify-center gap-2 text-primary mb-2">
              <Building2 className="h-5 w-5" />
              <span className="text-sm font-medium uppercase tracking-wider">Portal do Parceiro</span>
            </div>
            <CardTitle className="text-2xl">Acesso Exclusivo</CardTitle>
            <CardDescription>Entre com suas credenciais de parceiro</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="parceiro@empresa.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                placeholder="Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Entrando..." : "Entrar no Portal"}
            </Button>
          </form>
          <p className="text-center text-xs text-muted-foreground mt-4">
            Acesso exclusivo para parceiros credenciados.{" "}
            <a href="/auth" className="text-primary hover:underline">
              Ir para o Hub Gerencial
            </a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default PartnerLogin;

