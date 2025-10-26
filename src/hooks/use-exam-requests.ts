import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useStudentEnrollment } from './use-student-enrollment';
import { toast } from 'sonner';

export interface ExamRequest {
  id: string;
  enrollment_id: string;
  exam_type: 'teorico' | 'pratico';
  request_date: string;
  suggested_date: string | null;
  message: string | null;
  status: 'pending' | 'approved' | 'rejected';
  admin_response: string | null;
  scheduled_date: string | null;
  scheduled_time: string | null;
  scheduled_location: string | null;
}

interface UseExamRequestsResult {
  requests: ExamRequest[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * Hook para buscar as solicitações de exame de um aluno logado.
 */
export function useExamRequests(): UseExamRequestsResult {
  const { enrollment, isLoading: isLoadingEnrollment } = useStudentEnrollment();
  const [requests, setRequests] = useState<ExamRequest[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const enrollmentId = enrollment?.id;

  const fetchRequests = async () => {
    if (!enrollmentId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    
    try {
      const { data, error } = await supabase
        .from('exam_requests')
        .select('*')
        .eq('enrollment_id', enrollmentId)
        .order('request_date', { ascending: false });

      if (error) throw error;

      setRequests(data as ExamRequest[]);
    } catch (err) {
      console.error('Erro ao buscar solicitações de exame:', err);
      setError("Não foi possível carregar as solicitações de exame.");
      toast.error("Erro ao carregar solicitações.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!isLoadingEnrollment) {
        fetchRequests();
    }
  }, [enrollmentId, isLoadingEnrollment]);

  return { requests, isLoading, error, refetch: fetchRequests };
}