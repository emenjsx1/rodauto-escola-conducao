import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Edit } from 'lucide-react';
import { EnrollmentData } from '@/hooks/use-student-enrollment';
import EditStudentStatus from './EditStudentStatus';
import DataTableFilters from './DataTableFilters';
import { isSameDay } from 'date-fns';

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
  return <Badge variant="outline">N/A</Badge>;
};

const StudentCrmTable: React.FC = () => {
  const [allStudents, setAllStudents] = useState<EnrollmentData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<EnrollmentData | null>(null);

  // Estados de Filtro
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('enrollments')
        .select(`
            id, student_code, full_name, category, payment_status, created_at,
            theoretical_exam_status, theoretical_exam_date, theoretical_exam_score,
            practical_exam_status, practical_exam_date, practical_exam_score,
            final_status
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setAllStudents(data as EnrollmentData[]);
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

  const handleEdit = (student: EnrollmentData) => {
    setSelectedStudent(student);
    setIsModalOpen(true);
  };

  const handleUpdate = (updatedEnrollment: EnrollmentData) => {
    setAllStudents(prev => 
      prev.map(s => s.id === updatedEnrollment.id ? updatedEnrollment : s)
    );
    setSelectedStudent(updatedEnrollment);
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
              <TableHead>Categoria</TableHead>
              <TableHead>Pagamento</TableHead>
              <TableHead>Teórico</TableHead>
              <TableHead>Prático</TableHead>
              <TableHead>Status Final</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredStudents.length === 0 ? (
                <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                        Nenhum aluno corresponde aos filtros.
                    </TableCell>
                </TableRow>
            ) : (
                filteredStudents.map((student) => (
                <TableRow key={student.id}>
                    <TableCell className="font-medium">{student.student_code}</TableCell>
                    <TableCell>{student.full_name}</TableCell>
                    <TableCell>Cat. {student.category}</TableCell>
                    <TableCell>{getStatusBadge(student.payment_status)}</TableCell>
                    <TableCell>{getStatusBadge(student.theoretical_exam_status)}</TableCell>
                    <TableCell>{getStatusBadge(student.practical_exam_status)}</TableCell>
                    <TableCell>{getStatusBadge(student.final_status)}</TableCell>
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
                ))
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
        />
      )}
    </>
  );
};

export default StudentCrmTable;