import React, { useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Lock, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAdminAuth } from '@/hooks/use-admin-auth';
import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { supabase } from '@/integrations/supabase/client';

const Admin = () => {
  const { isAuthenticated, isReady } = useAdminAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && isReady) {
      // Redireciona para o dashboard se já estiver autenticado e for admin
      navigate('/admin/dashboard', { replace: true });
    }
  }, [isAuthenticated, isReady, navigate]);

  if (!isReady) {
    return (
        <div className="min-h-[70vh] flex items-center justify-center p-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
    );
  }
  
  // Se isReady é true e isAuthenticated é false, mostramos o formulário de login do Supabase
  if (isAuthenticated) {
    return null; // Já está navegando
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4 bg-muted">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <Lock className="mx-auto h-10 w-10 text-destructive mb-2" />
          <CardTitle className="text-2xl">Rodauto Admin</CardTitle>
          <p className="text-sm text-muted-foreground">Entre com suas credenciais de administrador</p>
        </CardHeader>
        <CardContent>
          <Auth
            supabaseClient={supabase}
            appearance={{ theme: ThemeSupa }}
            providers={[]}
            redirectTo={`${window.location.origin}/admin/dashboard`}
            view="sign_in"
            theme="light"
            localization={{
                variables: {
                    sign_in: {
                        email_label: 'Email',
                        password_label: 'Senha',
                        button_label: 'Entrar',
                        social_provider_text: 'Entrar com {{provider}}',
                        link_text: 'Já tem uma conta? Entrar',
                    },
                    sign_up: {
                        email_label: 'Email',
                        password_label: 'Criar Senha',
                        button_label: 'Criar Conta',
                        link_text: 'Não tem uma conta? Criar Conta',
                    },
                    forgotten_password: {
                        email_label: 'Email',
                        button_label: 'Enviar instruções de recuperação',
                        link_text: 'Esqueceu sua senha?',
                    },
                },
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default Admin;