import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useStudentAuth } from './use-student-auth';
import { toast } from 'sonner';

export interface EnrollmentData {
  id: string;
  student_code: string;
  full_name: string;
  category: string;
  payment_status: 'pending' | 'approved' | 'rejected' | 'review'; // Adicionado 'review'
  
  // Campos de Pagamento Adicionados
  total_price: number;
  amount_paid: number;
  payment_method: string | null;
  payment_option: 'total' | 'parcelas';
  payment_approved: boolean; // Adicionado para validação
  
  // Campos de Exame
  theoretical_exam_status: 'pending' | 'approved' | 'rejected' | null;
  theoretical_exam_date: string | null;
  theoretical_exam_score: number | null;
  practical_exam_status: 'pending' | 'approved' | 'rejected' | null;
  practical_exam_date: string | null;
  practical_exam_score: number | null;
  
  // Status Final
  final_status: 'em_curso' | 'concluido' | 'reprovado' | null;
  
  // Novo campo
  start_date: string | null;
  
  // Campos de Documentos Adicionados
  id_document_url: string | null;
  id_document_back_url: string | null;
}

interface UseStudentEnrollmentResult {
  enrollment: EnrollmentData | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void; // Adicionando refetch para atualizar após o pagamento
}

/**
 * Hook para buscar os dados de inscrição de UM aluno logado.
 */
export function useStudentEnrollment(): UseStudentEnrollmentResult {
  const { studentCode, isAuthenticated } = useStudentAuth();
  const [enrollment, setEnrollment] = useState<EnrollmentData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEnrollment = async () => {
    if (!isAuthenticated || !studentCode) {
      setEnrollment(null);
      setIsLoading(false);
      return;
    }
    
    setIsLoading(true);
    setError(null);
    
    try {
      const { data, error } = await supabase
        .from('enrollments')
        .select(`
            id, student_code, full_name, category, payment_status,
            total_price, amount_paid, payment_method, payment_option, payment_approved,
            theoretical_exam_status, theoretical_exam_date, theoretical_exam_score,
            practical_exam_status, practical_exam_date, practical_exam_score,
            final_status, start_date,
            id_document_url, id_document_back_url
        `)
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

  useEffect(() => {
    fetchEnrollment();
  }, [studentCode, isAuthenticated]);

  return { enrollment, isLoading, error, refetch: fetchEnrollment };
}