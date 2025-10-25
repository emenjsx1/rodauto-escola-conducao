import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface AdminAuthState {
  isAuthenticated: boolean;
  user: { id: string; email: string } | null;
  isAdmin: boolean;
}

const getInitialAuthState = (): AdminAuthState => ({
  isAuthenticated: false,
  user: null,
  isAdmin: false,
});

export function useAdminAuth() {
  const [authState, setAuthState] = useState<AdminAuthState>(getInitialAuthState());
  const [isReady, setIsReady] = useState(false);

  // Função para verificar se o usuário logado é um administrador
  const checkAdminStatus = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select('user_id')
        .eq('user_id', userId)
        .eq('is_active', true)
        .single();

      return !!data;
    } catch (error) {
      console.error('Error checking admin status:', error);
      return false;
    }
  };

  // Monitora o estado de autenticação do Supabase
  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (session?.user) {
        const user = session.user;
        const isAdmin = await checkAdminStatus(user.id);
        
        setAuthState({
          isAuthenticated: true,
          user: { id: user.id, email: user.email || 'N/A' },
          isAdmin: isAdmin,
        });

        if (!isAdmin) {
            // Se logou, mas não é admin, desloga imediatamente
            await supabase.auth.signOut();
            setAuthState(getInitialAuthState());
            toast.error("Acesso negado. Você não é um administrador.");
        }

      } else {
        setAuthState(getInitialAuthState());
      }
      setIsReady(true);
    });

    // Verifica a sessão inicial
    supabase.auth.getSession().then(async ({ data: { session } }) => {
        if (session?.user) {
            const user = session.user;
            const isAdmin = await checkAdminStatus(user.id);
            
            if (isAdmin) {
                setAuthState({
                    isAuthenticated: true,
                    user: { id: user.id, email: user.email || 'N/A' },
                    isAdmin: true,
                });
            } else {
                // Se a sessão existe mas não é admin, desloga
                await supabase.auth.signOut();
            }
        }
        setIsReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    setIsReady(false);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      
      // O onAuthStateChange cuidará da verificação de admin e do toast de sucesso/erro.
      return true;

    } catch (err: any) {
      console.error('Login Error:', err);
      toast.error(err.message || "Credenciais inválidas. Tente novamente.");
      return false;
    } finally {
      // A prontidão será definida pelo onAuthStateChange
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setAuthState(getInitialAuthState());
    toast.info("Sessão encerrada.");
  };

  return {
    ...authState,
    login,
    logout,
    isReady,
  };
}