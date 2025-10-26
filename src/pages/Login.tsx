import React, { useEffect } from 'react';
import { Auth } from '@supabase/auth-ui-react';
import { ThemeSupa } from '@supabase/auth-ui-shared';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/use-auth';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const Login: React.FC = () => {
  const { user, isLoading, isAdmin } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && user) {
      // Redirect authenticated users
      if (isAdmin) {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/aluno/dashboard', { replace: true });
      }
    }
  }, [user, isLoading, isAdmin, navigate]);

  if (isLoading || user) {
    return null; // Wait for loading or redirect
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900 p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl text-center">Acesso ao Sistema</CardTitle>
        </CardHeader>
        <CardContent>
          <Auth
            supabaseClient={supabase}
            providers={[]}
            appearance={{
              theme: ThemeSupa,
              variables: {
                default: {
                  colors: {
                    brand: 'hsl(var(--primary))',
                    brandAccent: 'hsl(var(--primary-foreground))',
                  },
                },
              },
            }}
            theme="light"
            redirectTo={window.location.origin}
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
                  button_label: 'Registar',
                  social_provider_text: 'Registar com {{provider}}',
                  link_text: 'Não tem uma conta? Registar',
                },
                forgotten_password: {
                  email_label: 'Email',
                  button_label: 'Enviar instruções de recuperação',
                  link_text: 'Esqueceu a senha?',
                },
                update_password: {
                  password_label: 'Nova Senha',
                  button_label: 'Atualizar Senha',
                },
              },
            }}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default Login;