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
        .limit(1); // Usando limit(1) em vez de single() para evitar 406

      return data && data.length > 0;
    } catch (error) {
      console.error('Error checking admin status:', error);
      return false;
    }
  };

  // Monitora o estado de autenticação do Supabase
  useEffect(() => {
    let isInitialCheckDone = false;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      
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
            // Se logou, mas não é admin, desloga imediatamente
            if (event !== 'SIGNED_OUT') { // Evita loop se já estiver deslogando
                await supabase.auth.signOut();
            }
            setAuthState(getInitialAuthState());
            if (event === 'SIGNED_IN') {
                toast.error("Acesso negado. Você não é um administrador.");
            }
        }

      } else {
        setAuthState(getInitialAuthState());
      }
      
      // Garante que isReady seja definido após a primeira verificação de estado
      if (!isInitialCheckDone) {
          setIsReady(true);
          isInitialCheckDone = true;
      }
    });

    // Força a verificação inicial do estado da sessão ao montar o componente
    supabase.auth.getSession().then(async ({ data: { session } }) => {
        if (!isInitialCheckDone) {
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
                    await supabase.auth.signOut();
                    setAuthState(getInitialAuthState());
                }
            }
            setIsReady(true);
            isInitialCheckDone = true;
        }
    });


    return () => subscription.unsubscribe();
  }, []); // Dependências vazias para rodar apenas na montagem

  const login = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      
      return true;

    } catch (err: any) {
      console.error('Login Error:', err);
      toast.error(err.message || "Credenciais inválidas. Tente novamente.");
      return false;
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    // O onAuthStateChange cuidará de setAuthState e toast.info
  };

  return {
    ...authState,
    login,
    logout,
    isReady,
  };
}