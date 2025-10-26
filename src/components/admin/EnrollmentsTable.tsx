import React, { useState, useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Filter, ChevronDown, Loader2, Check, X } from 'lucide-react';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { EnrollmentData, PaymentStatus } from '@/types/enrollment'; // Usando o tipo centralizado

// Usamos EnrollmentData como o tipo base para a tabela
type Enrollment = EnrollmentData;

interface EnrollmentsTableProps {
  data: Enrollment[];
  isLoading: boolean;
  refetch: () => void;
}

const statusMap: Record<PaymentStatus, { label: string, variant: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' }> = {
  pending: { label: 'Pendente', variant: 'warning' },
  approved: { label: 'Aprovado', variant: 'success' },
  rejected: { label: 'Rejeitado', variant: 'destructive' },
};

const EnrollmentsTable: React.FC<EnrollmentsTableProps> = ({ data, isLoading, refetch }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilters, setStatusFilters] = useState<PaymentStatus[]>([]);
  const [isUpdating, setIsUpdating] = useState<string | null>(null);

  const allStatuses: PaymentStatus[] = useMemo(() => {
    return Array.from(new Set(data.map(e => e.payment_status))) as PaymentStatus[];
  }, [data]);

  const filteredData = useMemo(() => {
    let filtered = data;

    if (searchTerm) {
      filtered = filtered.filter(e =>
        e.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.student_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilters.length > 0) {
      filtered = filtered.filter(e => statusFilters.includes(e.payment_status));
    }

    return filtered;
  }, [data, searchTerm, statusFilters]);

  const handleStatusFilterChange = (status: PaymentStatus, checked: boolean) => {
    setStatusFilters(prev =>
      checked ? [...prev, status] : prev.filter(s => s !== status)
    );
  };

  const handleUpdateStatus = async (enrollment: Enrollment, newStatus: PaymentStatus) => {
    if (enrollment.payment_status === newStatus) return;

    setIsUpdating(enrollment.id);

    const updatePayload: Partial<Enrollment> = {
      payment_status: newStatus,
      payment_approved: newStatus === 'approved',
      payment_approved_at: newStatus === 'approved' ? new Date().toISOString() : null,
    };

    // CORREÇÃO 3: start_date agora existe em Enrollment (EnrollmentData)
    // Se for aprovado, e o aluno ainda não tiver uma data de início, define a data de início agora.
    if (newStatus === 'approved' && !enrollment.start_date) {
        updatePayload.start_date = new Date().toISOString();
    }

    try {
      const { error } = await supabase
        .from('enrollments')
        .update(updatePayload)
        .eq('id', enrollment.id);

      if (error) throw error;

      toast.success(`Inscrição de ${enrollment.full_name} atualizada para ${statusMap[newStatus].label}.`);
      refetch();
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
      toast.error("Falha ao atualizar o status da inscrição.");
    } finally {
      setIsUpdating(null);
    }
  };

  const getStatusBadge = (status: PaymentStatus) => {
    const info = statusMap[status];
    return <Badge variant={info.variant}>{info.label}</Badge>;
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row gap-4 justify-between">
        <div className="relative w-full md:w-1/3">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Pesquisar por nome, código ou email..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="ml-auto">
              <Filter className="mr-2 h-4 w-4" /> Status ({statusFilters.length}) <ChevronDown className="ml-2 h-4 w-4 opacity-50" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[200px]">
            <DropdownMenuLabel>Filtrar por Status</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {allStatuses.map(status => {
              const info = statusMap[status];
              return (
                <DropdownMenuCheckboxItem
                  key={status}
                  checked={statusFilters.includes(status)}
                  onCheckedChange={(checked) => handleStatusFilterChange(status, checked)}
                >
                  {info.label}
                </DropdownMenuCheckboxItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Preço</TableHead>
              <TableHead>Pago</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredData.length > 0 ? (
              filteredData.map((enrollment) => (
                <TableRow key={enrollment.id}>
                  <TableCell className="font-medium">{enrollment.student_code}</TableCell>
                  <TableCell>{enrollment.full_name}</TableCell>
                  <TableCell>{enrollment.category}</TableCell>
                  <TableCell>{enrollment.total_price.toFixed(2)} MZN</TableCell>
                  <TableCell>{enrollment.amount_paid.toFixed(2)} MZN</TableCell>
                  <TableCell>{getStatusBadge(enrollment.payment_status)}</TableCell>
                  <TableCell className="text-right space-x-2">
                    {enrollment.payment_status !== 'approved' && (
                      <Button
                        variant="success"
                        size="sm"
                        onClick={() => handleUpdateStatus(enrollment, 'approved')}
                        disabled={isUpdating === enrollment.id}
                      >
                        {isUpdating === enrollment.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                      </Button>
                    )}
                    {enrollment.payment_status === 'pending' && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => handleUpdateStatus(enrollment, 'rejected')}
                        disabled={isUpdating === enrollment.id}
                      >
                        {isUpdating === enrollment.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />}
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  Nenhuma inscrição encontrada.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default EnrollmentsTable;