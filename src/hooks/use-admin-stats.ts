import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export interface AdminStats {
  totalStudents: number;
  approvedPayments: number;
  pendingPayments: number;
  inCourse: number;
  pendingExamRequests: number; // Novo campo
}

/**
 * Hook para buscar estatísticas chave do dashboard administrativo.
 */
export function useAdminStats() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      // 1. Total de Alunos (Total de Inscrições)
      const { count: totalStudents, error: totalError } = await supabase
        .from('enrollments')
        .select('*', { count: 'exact', head: true });

      if (totalError) throw totalError;

      // 2. Pagamentos Aprovados
      const { count: approvedPayments, error: approvedError } = await supabase
        .from('enrollments')
        .select('*', { count: 'exact', head: true })
        .eq('payment_status', 'approved');

      if (approvedError) throw approvedError;

      // 3. Pagamentos Pendentes (Review ou Pending)
      const { count: pendingPayments, error: pendingError } = await supabase
        .from('enrollments')
        .select('*', { count: 'exact', head: true })
        .in('payment_status', ['pending', 'review']);

      if (pendingError) throw pendingError;

      // 4. Alunos em Curso (Assumindo que pagamento aprovado e status final 'em_curso' ou null)
      const { count: inCourse, error: inCourseError } = await supabase
        .from('enrollments')
        .select('*', { count: 'exact', head: true })
        .eq('payment_approved', true)
        .eq('final_status', 'em_curso');

      if (inCourseError) throw inCourseError;
      
      // 5. Pedidos de Exame Pendentes
      const { count: pendingExamRequests, error: examRequestError } = await supabase
        .from('exam_requests')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'pending');

      if (examRequestError) throw examRequestError;


      setStats({
        totalStudents: totalStudents || 0,
        approvedPayments: approvedPayments || 0,
        pendingPayments: pendingPayments || 0,
        inCourse: inCourse || 0,
        pendingExamRequests: pendingExamRequests || 0,
      });

    } catch (err) {
      console.error('Erro ao buscar estatísticas do Admin:', err);
      setError("Não foi possível carregar as estatísticas do dashboard.");
      toast.error("Erro ao carregar dados do dashboard.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return { stats, isLoading, error, refetch: fetchStats };
}