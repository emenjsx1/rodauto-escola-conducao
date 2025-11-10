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
      const [
        { count: totalStudents, error: totalError },
        { count: approvedPayments, error: approvedError },
        { count: pendingPayments, error: pendingError },
        { count: inCourse, error: inCourseError },
        { count: pendingExamRequests, error: examRequestError },
      ] = await Promise.all([
        // 1. Total de Alunos (Total de Inscrições)
        supabase
          .from('enrollments')
          .select('*', { count: 'exact', head: true }),

        // 2. Pagamentos Aprovados
        supabase
          .from('enrollments')
          .select('*', { count: 'exact', head: true })
          .eq('payment_status', 'approved'),

        // 3. Pagamentos Pendentes (Review ou Pending)
        supabase
          .from('enrollments')
          .select('*', { count: 'exact', head: true })
          .in('payment_status', ['pending', 'review']),

        // 4. Alunos em Curso
        supabase
          .from('enrollments')
          .select('*', { count: 'exact', head: true })
          .eq('payment_approved', true)
          .eq('final_status', 'em_curso'),
          
        // 5. Pedidos de Exame Pendentes
        supabase
          .from('exam_requests')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'pending'),
      ]);

      // Check for errors after parallel execution
      if (totalError || approvedError || pendingError || inCourseError || examRequestError) {
          console.error('One or more Supabase queries failed:', { totalError, approvedError, pendingError, inCourseError, examRequestError });
          throw new Error("Falha ao buscar uma ou mais estatísticas.");
      }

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