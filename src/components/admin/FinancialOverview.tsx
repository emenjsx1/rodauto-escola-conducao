import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Loader2, Download, DollarSign, XCircle, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { format } from 'date-fns';

interface FinancialRecord {
  id: string;
  student_code: string;
  full_name: string;
  category: string;
  total_price: number;
  amount_paid: number;
  payment_method: string | null;
  payment_status: 'pending' | 'approved' | 'rejected' | 'review';
  payment_approved_at: string | null;
  created_at: string;
  payment_option: 'total' | 'parcelas';
  phone: string;
}

// Função auxiliar para exportar dados para CSV
const exportToCsv = (data: FinancialRecord[]) => {
  if (data.length === 0) {
    toast.warning("Nenhum dado para exportar.");
    return;
  }

  const headers = [
    "ID", "Código do Aluno", "Nome Completo", "Telefone", "Categoria", "Preço Total (MZN)", 
    "Valor Pago (MZN)", "Valor Pendente (MZN)", "Método de Pagamento", "Status do Pagamento", 
    "Data de Aprovação", "Data de Inscrição"
  ];

  const csvRows = data.map(row => {
    const remainingAmount = row.total_price - row.amount_paid;
    return [
        row.id,
        row.student_code,
        row.full_name,
        row.phone,
        row.category,
        row.total_price,
        row.amount_paid,
        remainingAmount,
        row.payment_method || 'N/A',
        row.payment_status,
        row.payment_approved_at ? format(new Date(row.payment_approved_at), 'dd/MM/yyyy HH:mm') : 'N/A',
        format(new Date(row.created_at), 'dd/MM/yyyy HH:mm'),
    ].map(String).map(s => `"${s.replace(/"/g, '""')}"`).join(',');
  });

  const csvContent = [
    headers.join(','),
    ...csvRows
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.setAttribute('download', `rodauto_financeiro_${format(new Date(), 'yyyyMMdd')}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  toast.success("Dados exportados com sucesso!");
};

interface FinancialOverviewProps {
    refetchTrigger: number; // Para forçar o refetch quando as tabelas filhas atualizarem
}

const FinancialOverview: React.FC<FinancialOverviewProps> = ({ refetchTrigger }) => {
  const [allRecords, setAllRecords] = useState<FinancialRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAllRecords = async () => {
    setIsLoading(true);
    try {
      // Busca todos os registros para calcular as estatísticas globais e preparar o CSV
      const { data, error } = await supabase
        .from('enrollments')
        .select(`
            id, student_code, full_name, category, total_price, amount_paid, 
            payment_method, payment_status, payment_approved_at, created_at, payment_option, phone
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setAllRecords(data as FinancialRecord[]);
    } catch (error) {
      console.error('Error fetching financial records for overview:', error);
      toast.error("Erro ao carregar estatísticas financeiras.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllRecords();
  }, [refetchTrigger]); // Refetch quando o trigger muda

  const { totalRevenue, approvedRevenue, pendingRevenue } = useMemo(() => {
    const amountPaidInTotal = allRecords.reduce((sum, r) => sum + r.amount_paid, 0);
    const totalRemaining = allRecords.reduce((sum, r) => sum + (r.total_price - r.amount_paid), 0);
    const fullyPaidCoursesValue = allRecords
      .filter(r => r.amount_paid >= r.total_price && r.payment_status === 'approved')
      .reduce((sum, r) => sum + r.total_price, 0);

    return {
      totalRevenue: amountPaidInTotal,
      approvedRevenue: fullyPaidCoursesValue,
      pendingRevenue: totalRemaining,
    };
  }, [allRecords]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-40">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Estatísticas Financeiras */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Total (Paga)</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{totalRevenue.toLocaleString('pt-MZ')} MZN</div>
            <p className="text-xs text-muted-foreground">Soma dos valores já pagos (aprovados ou em revisão).</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Total em Falta</CardTitle>
            <XCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{pendingRevenue.toLocaleString('pt-MZ')} MZN</div>
            <p className="text-xs text-muted-foreground">Soma dos valores pendentes (parcelas ou pagamento inicial).</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cursos Pagos Integralmente</CardTitle>
            <CheckCircle className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">{approvedRevenue.toLocaleString('pt-MZ')} MZN}</div>
            <p className="text-xs text-muted-foreground">Valor total de cursos 100% quitados.</p>
          </CardContent>
        </Card>
      </div>

      {/* Exportação */}
      <div className="flex justify-end">
        <Button onClick={() => exportToCsv(allRecords)} disabled={allRecords.length === 0} className="w-full md:w-auto">
          <Download className="h-4 w-4 mr-2" /> Exportar CSV ({allRecords.length})
        </Button>
      </div>
    </div>
  );
};

export default FinancialOverview;