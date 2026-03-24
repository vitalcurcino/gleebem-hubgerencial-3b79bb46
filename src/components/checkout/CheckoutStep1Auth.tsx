import { useState } from "react";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "../../integrations/supabase/client";
import { toast } from "sonner";
import {
  formatCPF,
  formatDate,
  formatPhone,
  isValidCPF,
  isValidDate,
  isValidEmail,
  isValidCell,
  onlyDigits,
} from "../../lib/validations";

export interface Step1Data {
  name: string;
  cpf: string;
  birthDate: string;
  phone: string;
  email: string;
}

interface Props {
  onComplete: (data: Step1Data) => void;
}

export function CheckoutStep1Auth({ onComplete }: Props) {
  const [mode, setMode] = useState<"register" | "login">("register");

  // Register fields
  const [name, setName] = useState("");
  const [cpf, setCpf] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);

  // Login fields
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showLoginPw, setShowLoginPw] = useState(false);

  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    if (!name.trim()) return toast.error("Informe seu nome completo.");
    if (!isValidCPF(cpf)) return toast.error("CPF invÃƒÂ¡lido.");
    if (!isValidDate(birthDate)) return toast.error("Data de nascimento invÃƒÂ¡lida.");
    if (!isValidCell(phone)) return toast.error("Telefone invÃƒÂ¡lido.");
    if (!isValidEmail(email)) return toast.error("E-mail invÃƒÂ¡lido.");
    if (password.length < 6) return toast.error("Senha deve ter no mÃƒÂ­nimo 6 caracteres.");
    if (password !== confirmPassword) return toast.error("Senhas nÃƒÂ£o conferem.");

    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: name.trim(),
            cpf: onlyDigits(cpf),
            birth_date: birthDate,
            phone: onlyDigits(phone),
          },
          emailRedirectTo: window.location.origin,
        },
      });
      if (error) throw error;

      toast.success("Conta criada com sucesso!");
      onComplete({
        name: name.trim(),
        cpf: formatCPF(cpf),
        birthDate,
        phone: formatPhone(phone),
        email: email.trim(),
      });
    } catch (err: any) {
      toast.error(err.message || "Erro ao criar conta.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!loginEmail.trim()) return toast.error("Informe seu e-mail.");
    if (!loginPassword) return toast.error("Informe sua senha.");

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword,
      });
      if (error) throw error;

      const meta = data.user?.user_metadata || {};
      onComplete({
        name: meta.full_name || "",
        cpf: meta.cpf ? formatCPF(meta.cpf) : "",
        birthDate: meta.birth_date || "",
        phone: meta.phone ? formatPhone(meta.phone) : "",
        email: data.user?.email || loginEmail.trim(),
      });
    } catch (err: any) {
      toast.error(err.message || "Erro ao entrar.");
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "border-border rounded-lg focus-visible:ring-primary";

  if (mode === "login") {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-xl font-bold text-foreground">Entrar na sua conta</h2>
          <p className="text-sm text-muted-foreground mt-1">
            FaÃƒÂ§a login para continuar sua compra.
          </p>
        </div>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>E-mail</Label>
            <Input
              type="email"
              placeholder="seu@email.com"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <Label>Senha</Label>
            <div className="relative">
              <Input
                type={showLoginPw ? "text" : "password"}
                placeholder="Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢Ã¢â‚¬Â¢"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setShowLoginPw(!showLoginPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showLoginPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <button className="text-xs text-primary hover:underline">
              Esqueci minha senha
            </button>
          </div>
        </div>

        <Button onClick={handleLogin} disabled={loading} className="w-full">
          {loading ? "Entrando..." : "Entrar e continuar"}
        </Button>

        <p className="text-sm text-center text-muted-foreground">
          NÃƒÂ£o tem conta?{" "}
          <button onClick={() => setMode("register")} className="text-primary font-medium hover:underline">
            Cadastre-se
          </button>
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Identifique-se</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Crie sua conta ou faÃƒÂ§a login para continuar.
        </p>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label>Nome completo</Label>
          <Input
            placeholder="Seu nome"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>CPF</Label>
            <Input
              placeholder="000.000.000-00"
              value={cpf}
              onChange={(e) => setCpf(formatCPF(e.target.value))}
              maxLength={14}
              className={`${inputClass} ${
                cpf.length === 14 && !isValidCPF(cpf) ? "border-destructive" : ""
              }`}
            />
            {cpf.length === 14 && !isValidCPF(cpf) && (
              <p className="text-xs text-destructive">CPF invÃƒÂ¡lido</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Data de nascimento</Label>
            <Input
              placeholder="DD/MM/AAAA"
              value={birthDate}
              onChange={(e) => setBirthDate(formatDate(e.target.value))}
              maxLength={10}
              className={inputClass}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Telefone</Label>
          <Input
            placeholder="00 00000-0000"
            value={phone}
            onChange={(e) => setPhone(formatPhone(e.target.value))}
            maxLength={13}
            className={inputClass}
          />
        </div>

        <div className="space-y-1.5">
          <Label>E-mail</Label>
          <Input
            type="email"
            placeholder="seu@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label>Senha</Label>
            <div className="relative">
              <Input
                type={showPw ? "text" : "password"}
                placeholder="MÃƒÂ­nimo 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label>Confirmar senha</Label>
            <div className="relative">
              <Input
                type={showConfirmPw ? "text" : "password"}
                placeholder="Repita a senha"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`${inputClass} ${
                  confirmPassword && password !== confirmPassword
                    ? "border-destructive"
                    : ""
                }`}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPw(!showConfirmPw)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
      </div>

      <Button onClick={handleRegister} disabled={loading} className="w-full">
        {loading ? "Criando conta..." : "Criar conta e continuar"}
      </Button>

      <p className="text-sm text-center text-muted-foreground">
        JÃƒÂ¡ tem conta?{" "}
        <button onClick={() => setMode("login")} className="text-primary font-medium hover:underline">
          FaÃƒÂ§a login
        </button>
      </p>
    </div>
  );
}
