import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface AuthState {
  studentCode: string | null;
  isAuthenticated: boolean;
  userId: string | null;
}

const LOCAL_STORAGE_KEY = 'rodauto_student_auth';

const getInitialAuthState = (): AuthState => {
  if (typeof window !== 'undefined') {
    const storedCode = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (storedCode) {
      // No modo simples, assumimos que se o código está no storage, o usuário está "autenticado"
      return {
        studentCode: storedCode,
        isAuthenticated: true,
        userId: 'mock-user-id', // Mock ID
      };
    }
  }
  return {
    studentCode: null,
    isAuthenticated: false,
    userId: null,
  };
};

export function useStudentAuth() {
  const [authState, setAuthState] = useState<AuthState>(getInitialAuthState());
  const [isReady, setIsReady] = useState(false);

  // No modo simples, o useEffect apenas verifica o estado inicial do localStorage
  useEffect(() => {
    // Simula a prontidão após a verificação inicial
    setIsReady(true);
  }, []);

  const login = async (code: string) => {
    setIsReady(false);
    try {
      // 1. Verifica se o aluno existe e se o pagamento foi aprovado
      const { data: enrollment, error } = await supabase
        .from('enrollments')
        .select('id, full_name, payment_approved')
        .eq('student_code', code)
        .eq('payment_approved', true)
        .limit(1); // Usando limit(1)

      if (error) {
        console.error("DB Query Error:", error);
        toast.error("Erro ao verificar o código. Tente novamente.");
        return false;
      }
      
      if (!enrollment || enrollment.length === 0) {
        toast.error("Código de estudante inválido ou pagamento não aprovado.");
        return false;
      }
      
      const student = enrollment[0];

      // 2. Autenticação bem-sucedida: armazena o código no localStorage
      localStorage.setItem(LOCAL_STORAGE_KEY, code);
      
      setAuthState({
        studentCode: code,
        isAuthenticated: true,
        userId: student.id, // Usamos o ID da inscrição como ID do usuário mock
      });
      toast.success(`Bem-vindo(a), ${student.full_name.split(' ')[0]}!`);
      return true;

    } catch (err) {
      console.error('Erro de login do aluno:', err);
      toast.error("Erro desconhecido ao tentar entrar.");
      return false;
    } finally {
      setIsReady(true);
    }
  };

  const logout = () => {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    setAuthState({ studentCode: null, isAuthenticated: false, userId: null });
    toast.info("Sessão encerrada.");
  };

  return {
    ...authState,
    login,
    logout,
    isReady,
  };
}