import React, { useState, useMemo } from 'react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Filter, ChevronDown, Loader2, Calendar as CalendarIcon } from 'lucide-react';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { format, isSameDay } from 'date-fns';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ptBR } from 'date-fns/locale';
import { EnrollmentData } from '@/types/enrollment'; // Usando o tipo centralizado

// Definindo o tipo localmente para a tabela CRM, que é o mesmo que EnrollmentData
type CrmEnrollmentData = EnrollmentData;

interface StudentCrmTableProps {
  data: CrmEnrollmentData[];
  isLoading: boolean;
  onEdit: (enrollment: CrmEnrollmentData) => void;
}

const statusMap: Record<string, { label: string, variant: 'default' | 'secondary' | 'destructive' | 'outline' | 'success' | 'warning' }> = {
  pending: { label: 'Pendente', variant: 'warning' },
  approved: { label: 'Aprovado', variant: 'success' },
  rejected: { label: 'Rejeitado', variant: 'destructive' },
  'em_curso': { label: 'Em Curso', variant: 'default' },
  'concluido': { label: 'Concluído', variant: 'success' },
  'reprovado': { label: 'Reprovado', variant: 'destructive' },
};

const StudentCrmTable: React.FC<StudentCrmTableProps> = ({ data, isLoading, onEdit }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilters, setStatusFilters] = useState<string[]>([]);
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);

  const allStatuses = useMemo(() => {
    const paymentStatuses = Array.from(new Set(data.map(e => e.payment_status)));
    const finalStatuses = Array.from(new Set(data.map(e => e.final_status || 'em_curso')));
    return [...paymentStatuses, ...finalStatuses].filter(Boolean) as string[];
  }, [data]);

  const filteredData = useMemo(() => {
    let filtered = data;

    if (searchTerm) {
      filtered = filtered.filter(s =>
        s.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.student_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        s.email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilters.length > 0) {
      filtered = filtered.filter(s =>
        statusFilters.includes(s.payment_status) || statusFilters.includes(s.final_status || 'em_curso')
      );
    }

    if (dateFilter) {
      // CORREÇÃO 2: created_at agora existe em CrmEnrollmentData (que é EnrollmentData)
      filtered = filtered.filter(s => 
        s.created_at && isSameDay(new Date(s.created_at), dateFilter)
      );
    }

    return filtered;
  }, [data, searchTerm, statusFilters, dateFilter]);

  const handleStatusFilterChange = (status: string, checked: boolean) => {
    setStatusFilters(prev =>
      checked ? [...prev, status] : prev.filter(s => s !== status)
    );
  };

  const getStatusBadge = (status: string | null | undefined, defaultStatus: string = 'em_curso') => {
    const key = status || defaultStatus;
    const info = statusMap[key] || { label: key, variant: 'default' };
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

        <div className="flex gap-4">
          {/* Filtro de Data */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant={"outline"}
                className={cn(
                  "w-[280px] justify-start text-left font-normal",
                  !dateFilter && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateFilter ? format(dateFilter, "PPP", { locale: ptBR }) : "Filtrar por Data de Inscrição"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={dateFilter}
                onSelect={setDateFilter}
                initialFocus
                locale={ptBR}
              />
              {dateFilter && (
                <div className="p-2 border-t">
                  <Button variant="ghost" onClick={() => setDateFilter(undefined)} className="w-full">
                    Limpar Filtro
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>

          {/* Filtro de Status */}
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
                const info = statusMap[status] || { label: status, variant: 'default' };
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
      </div>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Status Pagamento</TableHead>
              <TableHead>Status Final</TableHead>
              <TableHead>Inscrição</TableHead>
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
                  <TableCell>{getStatusBadge(enrollment.payment_status)}</TableCell>
                  <TableCell>{getStatusBadge(enrollment.final_status, 'em_curso')}</TableCell>
                  <TableCell>{format(new Date(enrollment.created_at), 'dd/MM/yyyy', { locale: ptBR })}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="secondary" size="sm" onClick={() => onEdit(enrollment)}>
                      Detalhes
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center">
                  Nenhum aluno encontrado.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default StudentCrmTable;