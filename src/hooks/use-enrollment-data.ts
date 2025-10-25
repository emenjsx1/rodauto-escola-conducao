import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useStudentAuth } from './use-student-auth';
import { toast } from 'sonner';

interface EnrollmentData {
  full_name: string;
  category: string;
  payment_status: 'pending' | 'approved' | 'rejected';
  // Adicione outros campos que você queira exibir no dashboard
}

interface UseEnrollmentDataResult {
  enrollment: EnrollmentData | null;
  isLoading: boolean;
  error: string | null;
}

export function useEnrollmentData(): UseEnrollmentDataResult {
  const { studentCode, isAuthenticated } = useStudentAuth();
  const [enrollment, setEnrollment] = useState<EnrollmentData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated || !studentCode) {
      setEnrollment(null);
      setIsLoading(false);
      return;
    }

    const fetchEnrollment = async () => {
      setIsLoading(true);
      setError(null);
      
      try {
        const { data, error } = await supabase
          .from('enrollments')
          .select('full_name, category, payment_status')
          .eq('student_code', studentCode)
          .single();

        if (error) throw error;

        setEnrollment(data as EnrollmentData);
      } catch (err) {
        console.error('Erro ao buscar dados da inscrição:', err);
        setError("Não foi possível carregar os dados da sua inscrição.");
        toast.error("Erro ao carregar dados do aluno.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchEnrollment();
  }, [studentCode, isAuthenticated]);

  return { enrollment, isLoading, error };
}