import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../integrations/supabase/client';
import { RegistrationWizard } from "../components/RegistrationWizard";
import { Header } from "../components/Header";

const Register = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        navigate('/auth');
      }
    };
    checkUser();
  }, [navigate]);

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-800 dark:bg-slate-950 dark:text-slate-100">
      <Header />
      <div className="p-4">
        <RegistrationWizard />
      </div>
    </div>
  );
};

export default Register;
