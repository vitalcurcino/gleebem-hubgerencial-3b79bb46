import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../integrations/supabase/client";
import { Button } from "../components/ui/button";
import { Card, CardContent } from "../components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { BrandLogo } from "../components/BrandLogo";
import { PartnerCompanies } from "../components/partner/PartnerCompanies";
import { PartnerForms } from "../components/partner/PartnerForms";
import { PartnerRegistrations } from "../components/partner/PartnerRegistrations";
import { Building2, Link2, ClipboardList, LogOut, User } from "lucide-react";
import { toast } from "sonner";

type PartnerProfile = {
  id: string;
  name: string | null;
  company_name: string | null;
  email: string;
};

const PartnerDashboard = () => {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const [orgUserIds, setOrgUserIds] = useState<string[]>([]);
  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate("/partner/login");
        return;
      }

      // Verify partner role
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", session.user.id);

      const isPartner = roles?.some(r => r.role === "partner");
      const isAdmin = roles?.some(r => r.role === "admin");

      if (!isPartner && !isAdmin) {
        toast.error("Acesso nÃƒÂ£o autorizado ao Portal do Parceiro.");
        await supabase.auth.signOut();
        navigate("/partner/login");
        return;
      }

      setUserId(session.user.id);

      // Load partner profile
      const { data: partnerData } = await supabase
        .from("partner_users")
        .select("id, name, company_name, email, organization_id")
        .eq("user_id", session.user.id)
        .single();

      setProfile(partnerData || {
        id: session.user.id,
        name: session.user.email,
        company_name: null,
        email: session.user.email || "",
      });

      // Load all user_ids from the same organization
      if (partnerData?.organization_id) {
        const { data: orgMembers } = await supabase
          .from("partner_users")
          .select("user_id")
          .eq("organization_id", partnerData.organization_id);
        setOrgUserIds(orgMembers?.map(m => m.user_id) || [session.user.id]);
      } else {
        setOrgUserIds([session.user.id]);
      }

      setLoading(false);
    };
    checkAuth();
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/partner/login");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground animate-pulse">Carregando portal...</p>
      </div>
    );
  }

  if (!userId) return null;

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      {/* Header */}
      <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo variant="light" />
            <div className="hidden md:block h-5 w-px bg-border" />
            <span className="hidden md:block text-sm font-medium text-muted-foreground">
              Portal do Parceiro
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden md:flex items-center gap-2 text-sm">
              <User className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">{profile?.name || profile?.email}</span>
              {profile?.company_name && (
                <>
                  <span className="text-muted-foreground/50">Ã‚Â·</span>
                  <span className="font-medium">{profile.company_name}</span>
                </>
              )}
            </div>
            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-1" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Welcome */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">
            OlÃƒÂ¡, {profile?.name?.split(" ")[0] || "Parceiro"}! Ã°Å¸â€˜â€¹
          </h1>
          <p className="text-muted-foreground">
            Gerencie suas empresas clientes e acompanhe os cadastros de vidas.
          </p>
        </div>

        <Tabs defaultValue="companies" className="w-full">
          <TabsList className="grid w-full grid-cols-3 max-w-lg mb-6">
            <TabsTrigger value="companies" className="flex items-center gap-2">
              <Building2 className="h-4 w-4" />
              <span className="hidden sm:inline">Empresas</span>
            </TabsTrigger>
            <TabsTrigger value="links" className="flex items-center gap-2">
              <Link2 className="h-4 w-4" />
              <span className="hidden sm:inline">Links</span>
            </TabsTrigger>
            <TabsTrigger value="registrations" className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4" />
              <span className="hidden sm:inline">Cadastros</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="companies">
            <PartnerCompanies userId={userId} userIds={orgUserIds} />
          </TabsContent>

          <TabsContent value="links">
            <PartnerForms userId={userId} userIds={orgUserIds} />
          </TabsContent>

          <TabsContent value="registrations">
            <PartnerRegistrations userId={userId} userIds={orgUserIds} />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default PartnerDashboard;

