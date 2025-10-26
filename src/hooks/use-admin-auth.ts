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

    // Se o onAuthStateChange não disparar imediatamente (o que é raro, mas possível),
    // podemos forçar a verificação inicial aqui, mas o onAuthStateChange é mais robusto.
    // Vamos confiar no onAuthStateChange para definir o estado inicial.
    
    // Se o componente for montado e o estado já estiver presente (via localStorage/session),
    // o onAuthStateChange deve disparar 'INITIAL_SESSION' ou 'SIGNED_OUT'.
    
    // Adicionando um fallback para garantir que isReady seja true mesmo que o listener falhe
    // (Embora o listener seja a forma correta de usar o Supabase Auth)
    setTimeout(() => {
        if (!isReady) {
            setIsReady(true);
        }
    }, 500);


    return () => subscription.unsubscribe();
  }, []); // Dependências vazias para rodar apenas na montagem

  const login = async (email: string, password: string) => {
    // Não definimos isReady=false aqui, pois o onAuthStateChange irá gerenciar o estado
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