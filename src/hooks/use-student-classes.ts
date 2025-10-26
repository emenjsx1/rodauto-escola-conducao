import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useStudentEnrollment } from './use-student-enrollment';

export interface ClassData {
  id: string;
  enrollment_id: string;
  class_type: 'teorica' | 'pratica';
  topic: string;
  class_date: string;
  status: 'agendada' | 'concluida' | 'cancelada';
  notes: string | null;
}

interface UseStudentClassesResult {
  classes: ClassData[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Hook para buscar as aulas agendadas de um aluno logado.
 */
export function useStudentClasses(): UseStudentClassesResult {
  const { enrollment, isLoading: isLoadingEnrollment } = useStudentEnrollment();
  const [classes, setClasses] = useState<ClassData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const enrollmentId = enrollment?.id;

  const fetchClasses = async () => {
    if (!enrollmentId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    
    try {
      // Nota: RLS está desativado para esta tabela, confiamos na filtragem pelo enrollment_id.
      const { data, error } = await supabase
        .from('classes')
        .select('*')
        .eq('enrollment_id', enrollmentId)
        .order('class_date', { ascending: true });

      if (error) throw error;

      setClasses(data as ClassData[]);
    } catch (err) {
      console.error('Erro ao buscar aulas:', err);
      setError("Não foi possível carregar a lista de aulas.");
      toast.error("Erro ao carregar aulas.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isLoadingEnrollment) {
        fetchClasses();
    }
  }, [enrollmentId, isLoadingEnrollment]);

  return { classes, isLoading, error, refetch: fetchClasses };
}