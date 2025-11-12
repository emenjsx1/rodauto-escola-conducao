import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Edit, DollarSign, ChevronLeft, ChevronRight, Phone, CheckCircle, XCircle } from 'lucide-react';
import { EnrollmentData } from '@/hooks/use-student-enrollment';
import EditStudentStatus from './EditStudentStatus';
import DataTableFilters from './DataTableFilters';
import { isSameDay, format } from 'date-fns';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

const getStatusBadge = (status: string | null) => {
  if (!status || status === 'pending') {
    return <Badge variant="warning">Pendente</Badge>;
  }
  if (status === 'approved' || status === 'concluido') {
    return <Badge variant="success">{status === 'concluido' ? 'Concluído' : 'Aprovado'}</Badge>;
  }
  if (status === 'rejected' || status === 'reprovado') {
    return <Badge variant="destructive">{status === 'reprovado' ? 'Reprovado' : 'Rejeitado'}</Badge>;
  }
  if (status === 'em_curso') {
    return <Badge variant="default">Em Curso</Badge>;
  }
  if (status === 'review') {
    return <Badge variant="warning" className="bg-blue-100 text-blue-700 hover:bg-blue-100">Em Revisão</Badge>;
  }
  return <Badge variant="outline">N/A</Badge>;
};

// Estendendo o tipo para incluir os campos de pagamento necessários, contagem de aulas e novos campos
interface CrmEnrollmentData extends EnrollmentData {
    total_price: number;
    amount_paid: number;
    payment_option: 'total' | 'parcelas';
    theoretical_classes_count: number;
    practical_classes_count: number;
    start_date: string | null;
    phone: string; // Adicionado
    phone_confirmed: boolean; // Adicionado
}

const PAGE_SIZE = 10;

const StudentCrmTable: React.FC = () => {
  const [allStudents, setAllStudents] = useState<CrmEnrollmentData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<CrmEnrollmentData | null>(null);
  const [isUpdatingPhone, setIsUpdatingPhone] = useState<string | null>(null);

  // Estados de Paginação e Filtro
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [isFiltering, setIsFiltering] = useState(false);

  useEffect(() => {
    fetchStudents(currentPage, searchTerm, dateFilter);
  }, [currentPage, searchTerm, dateFilter]);

  const fetchStudents = async (page: number, search: string, date: Date | undefined) => {
    setIsLoading(true);
    const offset = page * PAGE_SIZE;

    try {
      let query = supabase
        .from('enrollments')
        .select(`
            *,
            theoretical_classes_count:classes(count).eq(class_type, 'teorica').eq(status, 'concluida'),
            practical_classes_count:classes(count).eq(class_type, 'pratica').eq(status, 'concluida')
        `, { count: 'exact' })
        .order('created_at', { ascending: false });

      // Se houver filtro de texto ou data, buscamos todos para filtrar no cliente
      if (search || date) {
        setIsFiltering(true);
        query = supabase
            .from('enrollments')
            .select(`
                *,
                theoretical_classes_count:classes(count).eq(class_type, 'teorica').eq(status, 'concluida'),
                practical_classes_count:classes(count).eq(class_type, 'pratica').eq(status, 'concluida')
            `)
            .order('created_at', { ascending: false });
      } else {
        // Paginação eficiente no servidor
        setIsFiltering(false);
        query = query.range(offset, offset + PAGE_SIZE - 1);
      }
      
      const { data: enrollmentsData, error: enrollmentsError, count } = await query;

      if (enrollmentsError) throw enrollmentsError;

      let finalEnrollments = enrollmentsData as any[];
      let finalCount = count || 0;

      // 1. Filtragem no cliente (se necessário)
      if (search || date) {
        const lowerCaseSearch = search.toLowerCase();
        finalEnrollments = finalEnrollments.filter((e: any) => 
            e.full_name.toLowerCase().includes(lowerCaseSearch) ||
            e.student_code.toLowerCase().includes(lowerCaseSearch)
        );
        if (date) {
            finalEnrollments = finalEnrollments.filter((e: any) => 
                isSameDay(new Date(e.created_at), date)
            );
        }
        finalCount = finalEnrollments.length;
        
        // Paginação no cliente após a filtragem
        finalEnrollments = finalEnrollments.slice(offset, offset + PAGE_SIZE);
      }
      
      // 2. Combinar dados e extrair contagens
      const combinedData: CrmEnrollmentData[] = finalEnrollments.map((e: any) => ({
          ...e,
          // Supabase retorna a contagem como um array de objetos { count: N }. Acessamos de forma segura.
          theoretical_classes_count: e.theoretical_classes_count?.[0]?.count || 0,
          practical_classes_count: e.practical_classes_count?.[0]?.count || 0,
      })) as CrmEnrollmentData[];

      setAllStudents(combinedData);
      setTotalCount(finalCount);
    } catch (error) {
      console.error('Error fetching students:', error);
      toast.error("Erro ao carregar a lista de alunos.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (student: CrmEnrollmentData) => {
    setSelectedStudent(student);
    setIsModalOpen(true);
  };

  const handleUpdate = (updatedEnrollment: EnrollmentData) => {
    // O hook useStudentEnrollment não tem todos os campos, então precisamos garantir que o tipo seja CrmEnrollmentData
    setAllStudents(prev => 
      prev.map(s => s.id === updatedEnrollment.id ? { 
        ...s, 
        ...updatedEnrollment,
        // Mantemos as contagens de aulas e outros campos que não são atualizados pelo modal de status
        theoretical_classes_count: s.theoretical_classes_count,
        practical_classes_count: s.practical_classes_count,
        phone: s.phone,
        phone_confirmed: s.phone_confirmed,
      } as CrmEnrollmentData : s)
    );
    setSelectedStudent(prev => prev ? { 
        ...prev, 
        ...updatedEnrollment,
        // Mantemos as contagens de aulas
        theoretical_classes_count: prev.theoretical_classes_count,
        practical_classes_count: prev.practical_classes_count,
        phone: prev.phone,
        phone_confirmed: prev.phone_confirmed,
    } as CrmEnrollmentData : null);
  };
  
  const handleTogglePhoneConfirmed = async (student: CrmEnrollmentData, checked: boolean) => {
    setIsUpdatingPhone(student.id);
    try {
        const { error } = await supabase
            .from('enrollments')
            .update({ phone_confirmed: checked })
            .eq('id', student.id);

        if (error) throw error;

        toast.success(`Status de contacto atualizado para ${checked ? 'Confirmado' : 'Pendente'}.`);
        
        // Atualiza o estado local
        setAllStudents(prev => 
            prev.map(s => s.id === student.id ? { ...s, phone_confirmed: checked } as CrmEnrollmentData : s)
        );

    } catch (error) {
        console.error('Erro ao atualizar status de telefone:', error);
        toast.error("Erro ao atualizar status de contacto.");
    } finally {
        setIsUpdatingPhone(null);
    }
  };
  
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

  if (allStudents.length === 0 && totalCount === 0) {
    return (
      <div className="text-center p-10 bg-card rounded-lg shadow">
        <p className="text-lg text-muted-foreground">Nenhum aluno encontrado.</p>
      </div>
    );
  }

  return (
    <>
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
        placeholder="Pesquisar por nome ou código do aluno..."
        onClear={handleClearFilters}
      />

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nome / Telefone</TableHead>
              <TableHead>Cat.</TableHead>
              <TableHead className="text-center">Pagamento</TableHead>
              <TableHead className="text-right">Valor Pago</TableHead>
              <TableHead className="text-center">Aulas T.</TableHead>
              <TableHead className="text-center">Aulas P.</TableHead>
              <TableHead>Teórico</TableHead>
              <TableHead>Prático</TableHead>
              <TableHead>Status Final</TableHead>
              <TableHead className="text-center">Contacto</TableHead>
              <TableHead className="w-[100px] text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {allStudents.length === 0 ? (
                <TableRow>
                    <TableCell colSpan={12} className="h-24 text-center text-muted-foreground">
                        Nenhum aluno corresponde aos filtros.
                    </TableCell>
                </TableRow>
            ) : (
                allStudents.map((student) => {
                    const isFullyPaid = student.amount_paid >= student.total_price;
                    const paymentDisplay = isFullyPaid 
                        ? <Badge variant="success">Pago Total</Badge> 
                        : student.payment_option === 'parcelas' 
                        ? <Badge variant="warning">Parcial</Badge>
                        : getStatusBadge(student.payment_status);

                    return (
                        <TableRow key={student.id}>
                            <TableCell className="font-medium">{student.student_code}</TableCell>
                            <TableCell>
                                <p className="font-semibold">{student.full_name}</p>
                                <p className="text-xs text-muted-foreground flex items-center">
                                    <Phone className="h-3 w-3 mr-1" /> {student.phone}
                                </p>
                            </TableCell>
                            <TableCell>Cat. {student.category}</TableCell>
                            <TableCell className="text-center">{paymentDisplay}</TableCell>
                            <TableCell className="text-right font-semibold">
                                {student.amount_paid.toLocaleString('pt-MZ')} MZN 
                                {student.payment_option === 'parcelas' && !isFullyPaid && (
                                    <span className="text-xs text-muted-foreground block">
                                        / {student.total_price.toLocaleString('pt-MZ')} MZN
                                    </span>
                                )}
                            </TableCell>
                            <TableCell className="text-center">
                                <Badge variant={student.theoretical_classes_count >= 40 ? 'success' : 'destructive'}>
                                    {student.theoretical_classes_count}/40
                                </Badge>
                            </TableCell>
                            <TableCell className="text-center">
                                <Badge variant={student.practical_classes_count >= 27 ? 'success' : 'destructive'}>
                                    {student.practical_classes_count}/27
                                </Badge>
                            </TableCell>
                            <TableCell>{getStatusBadge(student.theoretical_exam_status)}</TableCell>
                            <TableCell>{getStatusBadge(student.practical_exam_status)}</TableCell>
                            <TableCell>{getStatusBadge(student.final_status)}</TableCell>
                            <TableCell className="text-center">
                                <div className="flex items-center justify-center">
                                    <Switch
                                        checked={student.phone_confirmed}
                                        onCheckedChange={(checked) => handleTogglePhoneConfirmed(student, checked)}
                                        disabled={isUpdatingPhone === student.id}
                                        id={`phone-switch-${student.id}`}
                                    />
                                    <label htmlFor={`phone-switch-${student.id}`} className="sr-only">
                                        {student.phone_confirmed ? 'Confirmado' : 'Pendente'}
                                    </label>
                                </div>
                                <Badge 
                                    variant={student.phone_confirmed ? 'success' : 'destructive'} 
                                    className="mt-1 text-xs h-4"
                                >
                                    {student.phone_confirmed ? 'Confirmado' : 'Ligar'}
                                </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                            <Button 
                                variant="outline" 
                                size="sm" 
                                onClick={() => handleEdit(student)}
                            >
                                <Edit className="h-4 w-4 mr-2" />
                                Editar
                            </Button>
                            </TableCell>
                        </TableRow>
                    );
                })
            )}
          </TableBody>
        </Table>
      </div>
      
      {/* Paginação */}
      <div className="flex items-center justify-between mt-4">
        <p className="text-sm text-muted-foreground">
            {isFiltering ? `Mostrando ${allStudents.length} de ${totalCount} resultados filtrados.` : `Página ${currentPage + 1} de ${totalPages} (${totalCount} total)`}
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

      {selectedStudent && (
        <EditStudentStatus
          enrollment={selectedStudent}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onUpdate={handleUpdate}
          theoreticalClassesCount={selectedStudent.theoretical_classes_count}
          practicalClassesCount={selectedStudent.practical_classes_count}
        />
      )}
    </>
  );
};

export default StudentCrmTable;