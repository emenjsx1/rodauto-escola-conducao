import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Loader2, Download, DollarSign, XCircle, CheckCircle, ChevronLeft, ChevronRight, Phone } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { format, isSameDay } from 'date-fns';
import DataTableFilters from './DataTableFilters';
import { cn } from '@/lib/utils';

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
  phone: string; // Adicionado o telefone
}

const getStatusBadge = (record: FinancialRecord) => {
  const isFullyPaid = record.amount_paid >= record.total_price && record.payment_status === 'approved';
  const isPartialAndPending = record.payment_option === 'parcelas' && record.amount_paid < record.total_price;
  
  if (isFullyPaid) {
    return <Badge variant="success">Pago Total</Badge>;
  }
  
  if (isPartialAndPending) {
    // Status para pagamento parcelado incompleto (1ª parcela aprovada, 2ª pendente)
    return <Badge variant="partial" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Incompleto (2ª Parcela)</Badge>;
  }

  switch (record.payment_status) {
    case 'rejected':
      return <Badge variant="destructive">Rejeitado</Badge>;
    case 'review':
      // Se o pagamento inicial ou a 2ª parcela estiver em revisão
      return <Badge variant="warning" className="bg-blue-100 text-blue-700 hover:bg-blue-100">Em Revisão</Badge>;
    case 'pending':
    default:
      // Pagamento inicial pendente (sem comprovante enviado)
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
        row.phone, // Adicionado ao CSV
        row.category,
        row.total_price,
        row.amount_paid,
        remainingAmount, // Valor Pendente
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

const PAGE_SIZE = 10;

const FinancialTable: React.FC = () => {
  const [allRecords, setAllRecords] = useState<FinancialRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Estados de Paginação e Filtro
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [isFiltering, setIsFiltering] = useState(false);

  useEffect(() => {
    fetchFinancialRecords(currentPage, searchTerm, dateFilter);
  }, [currentPage, searchTerm, dateFilter]);

  const fetchFinancialRecords = async (page: number, search: string, date: Date | undefined) => {
    setIsLoading(true);
    const offset = page * PAGE_SIZE;

    try {
      let query = supabase
        .from('enrollments')
        .select(`
            id, student_code, full_name, category, total_price, amount_paid, 
            payment_method, payment_status, payment_approved_at, created_at, payment_option, phone
        `, { count: 'exact' })
        .order('created_at', { ascending: false });

      // Se houver filtro de texto ou data, buscamos todos para filtrar no cliente
      if (search || date) {
        setIsFiltering(true);
        query = supabase
            .from('enrollments')
            .select(`
                id, student_code, full_name, category, total_price, amount_paid, 
                payment_method, payment_status, payment_approved_at, created_at, payment_option, phone
            `)
            .order('created_at', { ascending: false });
      } else {
        // Paginação eficiente no servidor
        setIsFiltering(false);
        query = query.range(offset, offset + PAGE_SIZE - 1);
      }
      
      const { data, error, count } = await query;

      if (error) throw error;

      let finalData = data as FinancialRecord[];
      let finalCount = count || 0;

      // Filtragem no cliente (se necessário)
      if (search || date) {
        const lowerCaseSearch = search.toLowerCase();
        finalData = finalData.filter(r => 
          r.full_name.toLowerCase().includes(lowerCaseSearch) ||
          r.student_code.toLowerCase().includes(lowerCaseSearch)
        );
        if (date) {
            finalData = finalData.filter(r => 
                isSameDay(new Date(r.created_at), date)
            );
        }
        finalCount = finalData.length;
        
        // Paginação no cliente após a filtragem
        finalData = finalData.slice(offset, offset + PAGE_SIZE);
      }

      setAllRecords(finalData);
      setTotalCount(finalCount);
    } catch (error) {
      console.error('Error fetching financial records:', error);
      toast.error("Erro ao carregar registros financeiros.");
    } finally {
      setIsLoading(false);
    }
  };

  const { totalRevenue, approvedRevenue, pendingRevenue } = useMemo(() => {
    // Receita Total (Paga): Soma dos valores já pagos (amount_paid)
    const amountPaidInTotal = allRecords.reduce((sum, r) => sum + r.amount_paid, 0);
    
    // Valor Total em Falta (Pendente): Soma dos valores restantes (total_price - amount_paid)
    const totalRemaining = allRecords.reduce((sum, r) => sum + (r.total_price - r.amount_paid), 0);

    // Cursos Pagos Integralmente: Valor total de cursos 100% quitados (amount_paid >= total_price AND approved)
    const fullyPaidCoursesValue = allRecords
      .filter(r => r.amount_paid >= r.total_price && r.payment_status === 'approved')
      .reduce((sum, r) => sum + r.total_price, 0);

    return {
      totalRevenue: amountPaidInTotal,
      approvedRevenue: fullyPaidCoursesValue,
      pendingRevenue: totalRemaining,
    };
  }, [allRecords]);

  const handleClearFilters = () => {
    setSearchTerm('');
    setDateFilter(undefined);
    setCurrentPage(0);
  };
  
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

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

      {/* Filtros e Exportação */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <DataTableFilters
            searchTerm={searchTerm}
            onSearchChange={(term) => {
                setSearchTerm(term);
                setCurrentPage(0);
            }}
            dateFilter={dateFilter}
            onDateFilterChange={(date) => {
                setDateFilter(date);
                setCurrentPage(0);
            }}
            placeholder="Pesquisar por nome ou código..."
            onClear={handleClearFilters}
        />
        {/* Nota: A exportação CSV usa os dados filtrados, mas não paginados. Se a base for enorme, isso pode ser lento. */}
        <Button onClick={() => exportToCsv(allRecords)} disabled={allRecords.length === 0} className="w-full md:w-auto">
          <Download className="h-4 w-4 mr-2" /> Exportar CSV ({totalCount})
        </Button>
      </div>

      <div className="overflow-x-auto border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nome / Telefone</TableHead>
              <TableHead>Cat.</TableHead>
              <TableHead className="text-right">Valor Pago</TableHead>
              <TableHead className="text-right">Valor Pendente</TableHead>
              <TableHead>Método</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Data Inscrição</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {allRecords.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                  Nenhum registro financeiro corresponde aos filtros.
                </TableCell>
              </TableRow>
            ) : (
              allRecords.map((r) => {
                const remainingAmount = r.total_price - r.amount_paid;
                
                return (
                <TableRow key={r.id}>
                  <TableCell className="font-medium">{r.student_code}</TableCell>
                  <TableCell>
                    <p className="font-semibold">{r.full_name}</p>
                    <a 
                        href={`tel:${r.phone}`} 
                        className="text-xs text-muted-foreground flex items-center hover:text-primary transition-colors"
                        title={`Ligar para ${r.phone}`}
                    >
                        <Phone className="h-3 w-3 mr-1" /> {r.phone}
                    </a>
                  </TableCell>
                  <TableCell>Cat. {r.category}</TableCell>
                  <TableCell className="text-right font-semibold text-success">
                    {r.amount_paid.toLocaleString('pt-MZ')} MZN
                    <span className="text-xs text-muted-foreground block font-normal">
                        (Total: {r.total_price.toLocaleString('pt-MZ')} MZN)
                    </span>
                  </TableCell>
                  <TableCell className={cn("text-right font-semibold", remainingAmount > 0 ? 'text-destructive' : 'text-muted-foreground')}>
                    {remainingAmount > 0 ? `${remainingAmount.toLocaleString('pt-MZ')} MZN` : '0 MZN'}
                  </TableCell>
                  <TableCell>{r.payment_method?.toUpperCase() || 'N/A'}</TableCell>
                  <TableCell>{getStatusBadge(r)}</TableCell>
                  <TableCell className="text-sm">{format(new Date(r.created_at), 'dd/MM/yyyy')}</TableCell>
                </TableRow>
              )})
            )}
          </TableBody>
        </Table>
      </div>
      
      {/* Paginação */}
      <div className="flex items-center justify-between mt-4">
        <p className="text-sm text-muted-foreground">
            {isFiltering ? `Mostrando ${allRecords.length} de ${totalCount} resultados filtrados.` : `Página ${currentPage + 1} de ${totalPages} (${totalCount} total)`}
        </p>
        {!isFiltering && (
            <div className="space-x-2">
                <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setCurrentPage(prev => Math.max(0, prev - 1))}
                    disabled={currentPage === 0}
                >
                    <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                    variant="outline"
                    size="icon"
                    onClick={() => setCurrentPage(prev => Math.min(totalPages - 1, prev + 1))}
                    disabled={currentPage >= totalPages - 1}
                >
                    <ChevronRight className="h-4 w-4" />
                </Button>
            </div>
        )}
      </div>
    </div>
  );
};

export default FinancialTable;