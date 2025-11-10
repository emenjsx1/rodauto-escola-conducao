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
        .limit(1);

      return data && data.length > 0;
    } catch (error) {
      console.error('Error checking admin status:', error);
      return false;
    }
  };

  // Monitora o estado de autenticação do Supabase
  useEffect(() => {
    let isMounted = true;
    
    const handleSession = async (session: any | null) => {
        if (!isMounted) return;

        if (session?.user) {
            const user = session.user;
            const isAdmin = await checkAdminStatus(user.id);
            
            if (!isMounted) return;

            if (isAdmin) {
                setAuthState({
                    isAuthenticated: true,
                    user: { id: user.id, email: user.email || 'N/A' },
                    isAdmin: true,
                });
            } else {
                // Se logou, mas não é admin, desloga imediatamente
                await supabase.auth.signOut();
                setAuthState(getInitialAuthState());
                toast.error("Acesso negado. Você não é um administrador.");
            }
        } else {
            setAuthState(getInitialAuthState());
        }
        
        // Garante que isReady seja definido após a primeira verificação de estado
        setIsReady(true);
    };

    // 1. Verifica a sessão inicial
    supabase.auth.getSession().then(({ data: { session } }) => {
        handleSession(session);
    });

    // 2. Configura o listener para mudanças futuras
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'INITIAL_SESSION') {
            handleSession(session);
        }
    });

    return () => {
        isMounted = false;
        subscription.unsubscribe();
    };
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      
      // O onAuthStateChange cuidará da verificação de admin e setAuthState
      return true;

    } catch (err: any) {
      console.error('Login Error:', err);
      toast.error(err.message || "Credenciais inválidas. Tente novamente.");
      return false;
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  return {
    ...authState,
    login,
    logout,
    isReady,
  };
}