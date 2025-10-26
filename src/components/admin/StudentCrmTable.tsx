import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Edit, DollarSign } from 'lucide-react';
import { EnrollmentData } from '@/hooks/use-student-enrollment';
import EditStudentStatus from './EditStudentStatus';
import DataTableFilters from './DataTableFilters';
import { isSameDay, format } from 'date-fns';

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

// Estendendo o tipo para incluir os campos de pagamento necessários e contagem de aulas
interface CrmEnrollmentData extends EnrollmentData {
    total_price: number;
    amount_paid: number;
    payment_option: 'total' | 'parcelas';
    theoretical_classes_count: number;
    practical_classes_count: number;
    start_date: string | null; // Adicionado
    created_at: string; // Adicionado para resolver o erro de filtro
}

const StudentCrmTable: React.FC = () => {
  const [allStudents, setAllStudents] = useState<CrmEnrollmentData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<CrmEnrollmentData | null>(null);

  // Estados de Filtro
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    setIsLoading(true);
    try {
      // 1. Buscar todas as inscrições com dados de pagamento e exames, e as aulas relacionadas
      const { data: enrollmentsData, error: enrollmentsError } = await supabase
        .from('enrollments')
        .select(`
            id, student_code, full_name, category, payment_status, created_at,
            theoretical_exam_status, theoretical_exam_date, theoretical_exam_score,
            practical_exam_status, practical_exam_date, practical_exam_score,
            final_status, total_price, amount_paid, payment_option, start_date,
            classes(class_type, status)
        `)
        .order('created_at', { ascending: false });

      if (enrollmentsError) throw enrollmentsError;

      // 2. Processar a contagem de aulas no cliente
      const combinedData: CrmEnrollmentData[] = enrollmentsData.map((e: any) => {
        const theoreticalClasses = e.classes.filter((c: any) => c.class_type === 'teorica' && c.status === 'concluida').length;
        const practicalClasses = e.classes.filter((c: any) => c.class_type === 'pratica' && c.status === 'concluida').length;
        
        // Remove a propriedade 'classes' antes de retornar o objeto principal
        const { classes, ...enrollmentDetails } = e;

        return {
            ...enrollmentDetails,
            theoretical_classes_count: theoreticalClasses,
            practical_classes_count: practicalClasses,
        } as CrmEnrollmentData;
      });

      setAllStudents(combinedData);
    } catch (error) {
      console.error('Error fetching students:', error);
      toast.error("Erro ao carregar a lista de alunos.");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredStudents = useMemo(() => {
    let filtered = allStudents;
    const lowerCaseSearch = searchTerm.toLowerCase();

    if (lowerCaseSearch) {
      filtered = filtered.filter(s => 
        s.full_name.toLowerCase().includes(lowerCaseSearch) ||
        s.student_code.toLowerCase().includes(lowerCaseSearch)
      );
    }

    if (dateFilter) {
      filtered = filtered.filter(s => 
        isSameDay(new Date(s.created_at), dateFilter)
      );
    }

    return filtered;
  }, [allStudents, searchTerm, dateFilter]);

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
        // Mantemos as contagens de aulas, pois elas não são atualizadas pelo modal de status
        theoretical_classes_count: s.theoretical_classes_count,
        practical_classes_count: s.practical_classes_count,
      } as CrmEnrollmentData : s)
    );
    setSelectedStudent(prev => prev ? { 
        ...prev, 
        ...updatedEnrollment,
        // Mantemos as contagens de aulas
        theoretical_classes_count: prev.theoretical_classes_count,
        practical_classes_count: prev.practical_classes_count,
    } as CrmEnrollmentData : null);
  };
  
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

  if (allStudents.length === 0) {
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
        onSearchChange={setSearchTerm}
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        placeholder="Pesquisar por nome ou código do aluno..."
        onClear={handleClearFilters}
      />

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Cat.</TableHead>
              <TableHead className="text-center">Pagamento</TableHead>
              <TableHead className="text-right">Valor Pago</TableHead>
              <TableHead className="text-center">Aulas T.</TableHead>
              <TableHead className="text-center">Aulas P.</TableHead>
              <TableHead>Teórico</TableHead>
              <TableHead>Prático</TableHead>
              <TableHead>Status Final</TableHead>
              <TableHead>Data Início</TableHead>
              <TableHead className="w-[100px] text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredStudents.length === 0 ? (
                <TableRow>
                    <TableCell colSpan={12} className="h-24 text-center text-muted-foreground">
                        Nenhum aluno corresponde aos filtros.
                    </TableCell>
                </TableRow>
            ) : (
                filteredStudents.map((student) => {
                    const isFullyPaid = student.amount_paid >= student.total_price;
                    const paymentDisplay = isFullyPaid 
                        ? <Badge variant="success">Pago Total</Badge> 
                        : student.payment_option === 'parcelas' 
                        ? <Badge variant="warning">Parcial</Badge>
                        : getStatusBadge(student.payment_status);

                    return (
                        <TableRow key={student.id}>
                            <TableCell className="font-medium">{student.student_code}</TableCell>
                            <TableCell>{student.full_name}</TableCell>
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
                            <TableCell className="text-sm">
                                {student.start_date ? format(new Date(student.start_date), 'dd/MM/yyyy') : 'N/A'}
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