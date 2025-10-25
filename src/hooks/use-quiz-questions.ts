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
}

/**
 * Hook para buscar perguntas do quiz, opcionalmente filtradas por categoria.
 */
export function useQuizQuestions(category?: string): UseQuizQuestionsResult {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchQuestions = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      let query = supabase
        .from('quiz_questions')
        .select('*');

      if (category) {
        query = query.eq('category', category);
      }
      
      const { data, error } = await query;

      if (error) throw error;

      setQuestions(data as QuizQuestion[]);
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
  }, [category]);

  return { questions, isLoading, error, refetch: fetchQuestions };
}