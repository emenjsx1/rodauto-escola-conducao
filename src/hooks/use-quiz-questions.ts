import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface QuizQuestion {
  id: string;
  question_text: string;
  category: string;
  image_url: string | null;
  option_a: string;
  option_b: string;
  option_c: string;
  correct_option: 'A' | 'B' | 'C';
}

interface UseQuizQuestionsResult {
  questions: QuizQuestion[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  totalCount: number; // Adicionado
}

/**
 * Hook para buscar perguntas do quiz, opcionalmente filtradas por categoria e paginadas.
 */
export function useQuizQuestions(category?: string, page: number = 0, pageSize: number = 1000): UseQuizQuestionsResult {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [totalCount, setTotalCount] = useState(0);

  const fetchQuestions = async () => {
    setIsLoading(true);
    setError(null);
    
    const offset = page * pageSize;

    try {
      let query = supabase
        .from('quiz_questions')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false });

      if (category) {
        query = query.eq('category', category);
      }
      
      // Aplica paginação
      if (pageSize < 1000) { // Se estivermos paginando (não é o caso do simulador, mas sim da tabela admin)
          query = query.range(offset, offset + pageSize - 1);
      }
      
      const { data, error, count } = await query;

      if (error) throw error;

      setQuestions(data as QuizQuestion[]);
      setTotalCount(count || 0);
    } catch (err) {
      console.error('Erro ao buscar perguntas do quiz:', err);
      setError("Não foi possível carregar as perguntas do quiz.");
      toast.error("Erro ao carregar quiz.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchQuestions();
  }, [category, page, pageSize]);

  return { questions, isLoading, error, refetch: fetchQuestions, totalCount };
}