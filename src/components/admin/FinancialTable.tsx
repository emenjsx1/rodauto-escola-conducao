import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Loader2, Download, DollarSign, Users, CheckCircle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format, isSameDay } from 'date-fns';
import DataTableFilters from './DataTableFilters';

interface FinancialRecord {
  id: string;
  student_code: string;
  full_name: string;
  category: string;
  total_price: number;
  amount_paid: number;
  payment_method: string | null;
  payment_status: 'pending' | 'approved' | 'rejected';
  payment_approved_at: string | null;
  created_at: string;
}

const getStatusBadge = (status: FinancialRecord['payment_status']) => {
  switch (status) {
    case 'approved':
      return <Badge variant="success">Aprovado</Badge>;
    case 'rejected':
      return <Badge variant="destructive">Rejeitado</Badge>;
    case 'pending':
    default:
      return <Badge variant="warning">Pendente</Badge>;
  }
};

// Função auxiliar para exportar dados para CSV
const exportToCsv = (data: FinancialRecord[]) => {
  if (data.length === 0) {
    toast.warning("Nenhum dado para exportar.");
    return;
  }

  const headers = [
    "ID", "Código do Aluno", "Nome Completo", "Categoria", "Preço Total (MZN)", 
    "Valor Pago (MZN)", "Método de Pagamento", "Status do Pagamento", 
    "Data de Aprovação", "Data de Inscrição"
  ];

  const csvRows = data.map(row => [
    row.id,
    row.student_code,
    row.full_name,
    row.category,
    row.total_price,
    row.amount_paid,
    row.payment_method || 'N/A',
    row.payment_status,
    row.payment_approved_at ? format(new Date(row.payment_approved_at), 'dd/MM/yyyy HH:mm') : 'N/A',
    format(new Date(row.created_at), 'dd/MM/yyyy HH:mm'),
  ].map(String).map(s => `"${s.replace(/"/g, '""')}"`).join(','));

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


const FinancialTable: React.FC = () => {
  const [allRecords, setAllRecords] = useState<FinancialRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Estados de Filtro
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);

  useEffect(() => {
    fetchFinancialRecords();
  }, []);

  const fetchFinancialRecords = async () => {
    setIsLoading(true);
    try {
      // Seleciona apenas os campos relevantes para finanças
      const { data, error } = await supabase
        .from('enrollments')
        .select(`
            id, student_code, full_name, category, total_price, amount_paid, 
            payment_method, payment_status, payment_approved_at, created_at
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setAllRecords(data as FinancialRecord[]);
    } catch (error) {
      console.error('Error fetching financial records:', error);
      toast.error("Erro ao carregar registros financeiros.");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredRecords = useMemo(() => {
    let filtered = allRecords;
    const lowerCaseSearch = searchTerm.toLowerCase();

    if (lowerCaseSearch) {
      filtered = filtered.filter(r => 
        r.full_name.toLowerCase().includes(lowerCaseSearch) ||
        r.student_code.toLowerCase().includes(lowerCaseSearch)
      );
    }

    if (dateFilter) {
      filtered = filtered.filter(r => 
        isSameDay(new Date(r.created_at), dateFilter)
      );
    }

    return filtered;
  }, [allRecords, searchTerm, dateFilter]);

  const { totalRevenue, approvedRevenue, pendingRevenue } = useMemo(() => {
    const approved = filteredRecords
      .filter(r => r.payment_status === 'approved')
      .reduce((sum, r) => sum + r.amount_paid, 0);
    
    const pending = filteredRecords
      .filter(r => r.payment_status === 'pending')
      .reduce((sum, r) => sum + r.amount_paid, 0);

    return {
      totalRevenue: approved + pending,
      approvedRevenue: approved,
      pendingRevenue: pending,
    };
  }, [filteredRecords]); // Baseado nos registros filtrados

  const handleClearFilters = () => {
    setSearchTerm('');
    setDateFilter(undefined);
  };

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
            <CardTitle className="text-sm font-medium">Receita Total (Filtros Aplicados)</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{totalRevenue.toLocaleString('pt-MZ')} MZN</div>
            <p className="text-xs text-muted-foreground">Soma de todos os valores pagos/pendentes nos filtros atuais.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Aprovada</CardTitle>
            <CheckCircle className="h-4 w-4 text-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-success">{approvedRevenue.toLocaleString('pt-MZ')} MZN</div>
            <p className="text-xs text-muted-foreground">Pagamentos confirmados.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Pendente</CardTitle>
            <Users className="h-4 w-4 text-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-warning">{pendingRevenue.toLocaleString('pt-MZ')} MZN</div>
            <p className="text-xs text-muted-foreground">Pagamentos aguardando aprovação.</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros e Exportação */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <DataTableFilters
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            dateFilter={dateFilter}
            onDateFilterChange={setDateFilter}
            placeholder="Pesquisar por nome ou código..."
            onClear={handleClearFilters}
        />
        <Button onClick={() => exportToCsv(filteredRecords)} disabled={filteredRecords.length === 0} className="w-full md:w-auto">
          <Download className="h-4 w-4 mr-2" /> Exportar CSV ({filteredRecords.length})
        </Button>
      </div>

      <div className="overflow-x-auto border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Preço Total</TableHead>
              <TableHead>Valor Pago</TableHead>
              <TableHead>Método</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Data Inscrição</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRecords.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                  Nenhum registro financeiro corresponde aos filtros.
                </TableCell>
              </TableRow>
            ) : (
              filteredRecords.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.student_code}</TableCell>
                  <TableCell>{r.full_name}</TableCell>
                  <TableCell>Cat. {r.category}</TableCell>
                  <TableCell>{r.total_price.toLocaleString('pt-MZ')} MZN</TableCell>
                  <TableCell className="font-semibold text-success">{r.amount_paid.toLocaleString('pt-MZ')} MZN</TableCell>
                  <TableCell>{r.payment_method?.toUpperCase() || 'N/A'}</TableCell>
                  <TableCell>{getStatusBadge(r.payment_status)}</TableCell>
                  <TableCell className="text-sm">{format(new Date(r.created_at), 'dd/MM/yyyy')}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default FinancialTable;