import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useStudentEnrollment } from './use-student-enrollment';
import { toast } from 'sonner';

interface ClassCounts {
  theoretical: number;
  practical: number;
}

interface UseStudentClassesCountResult {
  counts: ClassCounts;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Hook para buscar a contagem de aulas concluídas de um aluno logado.
 */
export function useStudentClassesCount(): UseStudentClassesCountResult {
  const { enrollment, isLoading: isLoadingEnrollment } = useStudentEnrollment();
  const [counts, setCounts] = useState<ClassCounts>({ theoretical: 0, practical: 0 });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const enrollmentId = enrollment?.id;

  const fetchCounts = async () => {
    if (!enrollmentId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    
    try {
      const { data, error } = await supabase
        .from('classes')
        .select('class_type, status')
        .eq('enrollment_id', enrollmentId)
        .eq('status', 'concluida');

      if (error) throw error;

      const theoretical = data.filter(c => c.class_type === 'teorica').length;
      const practical = data.filter(c => c.class_type === 'pratica').length;

      setCounts({ theoretical, practical });
    } catch (err) {
      console.error('Erro ao buscar contagem de aulas:', err);
      setError("Não foi possível carregar a contagem de aulas.");
      toast.error("Erro ao carregar progresso das aulas.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isLoadingEnrollment) {
        fetchCounts();
    }
  }, [enrollmentId, isLoadingEnrollment]);

  return { counts, isLoading, error, refetch: fetchCounts };
}