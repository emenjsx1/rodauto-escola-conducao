import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface Course {
  id: string;
  category: string; // Ex: 'A', 'B', 'C'
  label: string; // Ex: 'Categoria B - Ligeiros'
  description: string;
  price: number;
  duration_months: number;
  is_active: boolean;
}

interface UseCoursesResult {
  courses: Course[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Hook para buscar a lista de cursos disponíveis.
 */
export function useCourses(): UseCoursesResult {
  const [courses, setCourses] = useState<Course[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchCourses = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .order('category', { ascending: true });

      if (error) {
        console.error('Supabase Error fetching courses:', error);
        throw error;
      }

      setCourses(data as Course[]);
    } catch (err) {
      console.error('Erro ao buscar cursos:', err);
      setError("Não foi possível carregar a lista de cursos.");
      toast.error("Erro ao carregar cursos.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCourses();
  }, []);

  return { courses, isLoading, error, refetch: fetchCourses };
}