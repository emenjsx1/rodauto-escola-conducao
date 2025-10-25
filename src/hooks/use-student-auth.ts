import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Session } from '@supabase/supabase-js';

interface AuthState {
  studentCode: string | null;
  isAuthenticated: boolean;
  userId: string | null;
}

const getInitialAuthState = (): AuthState => {
  // Tenta obter a sessão síncrona (pode ser nula ou incompleta)
  const session = supabase.auth.getSession();
  // session é uma Promise, precisamos esperar por ela ou tratar o acesso a .data
  // Como getSession é assíncrono, vamos confiar no useEffect para o estado inicial
  return {
    studentCode: null,
    isAuthenticated: false,
    userId: null,
  };
};

export function useStudentAuth() {
  const [authState, setAuthState] = useState<AuthState>(getInitialAuthState());
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    // Monitora mudanças de estado de autenticação do Supabase
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
        const user = session?.user;
        if (user) {
          // Claims personalizados do JWT (student_code) estão em app_metadata
          const studentCode = user.app_metadata?.student_code || null;
          setAuthState({
            studentCode: studentCode,
            isAuthenticated: true,
            userId: user.id,
          });
        }
      } else if (event === 'SIGNED_OUT') {
        setAuthState({
          studentCode: null,
          isAuthenticated: false,
          userId: null,
        });
      }
      setIsReady(true);
    });

    // Verifica o estado inicial após a montagem
    supabase.auth.getSession().then(({ data: { session } }) => {
        if (session) {
            const user = session.user;
            // Claims personalizados do JWT (student_code) estão em app_metadata
            const studentCode = user.app_metadata?.student_code || null;
            setAuthState({
                studentCode: studentCode,
                isAuthenticated: true,
                userId: user.id,
            });
        }
        setIsReady(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = async (code: string) => {
    setIsReady(false);
    try {
      // 1. Chama a Edge Function para autenticar e obter o JWT
      const { data, error } = await supabase.functions.invoke('student-auth', {
        body: { student_code: code },
      });

      if (error) {
        // Se a Edge Function retornar um erro 401 com a mensagem específica
        if (error.message.includes('Invalid or unapproved student code')) {
            toast.error("Acesso negado. Verifique se o seu pagamento foi aprovado.");
        } else {
            // Loga o erro completo para debug
            console.error("Edge Function Invocation Error:", error);
            toast.error("Erro ao tentar entrar. Tente novamente mais tarde.");
        }
        throw error;
      }
      
      // Se a Edge Function retornou sucesso (status 200), mas o corpo não tem o token
      if (!data || typeof data !== 'object' || !('token' in data)) {
          console.error("Edge Function returned success but missing token:", data);
          throw new Error("Falha ao gerar token. Resposta da função incompleta.");
      }

      // 2. Usa o JWT para criar uma sessão Supabase no cliente
      const { error: sessionError } = await supabase.auth.setSession({
        access_token: data.token,
        refresh_token: data.token, // Usamos o mesmo token para simplificar, embora não seja um refresh token real
      });

      if (sessionError) throw sessionError;

      // O onAuthStateChange cuidará de atualizar o estado
      return true;

    } catch (err) {
      console.error('Erro de login do aluno:', err);
      // Se o erro já foi tratado acima, não exibe o toast genérico
      if (!err.message.includes('Invalid or unapproved student code') && !err.message.includes('Falha ao gerar token')) {
        toast.error("Erro desconhecido ao tentar entrar.");
      }
      setAuthState({ studentCode: null, isAuthenticated: false, userId: null });
      return false;
    } finally {
      setIsReady(true);
    }
  };

  const logout = async () => {
    await supabase.auth.signOut();
    setAuthState({ studentCode: null, isAuthenticated: false, userId: null });
  };

  return {
    ...authState,
    login,
    logout,
    isReady,
  };
}