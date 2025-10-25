import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Edit, Users, CheckCircle, XCircle, Clock } from 'lucide-react';
import { EnrollmentData } from '@/hooks/use-student-enrollment';
import EditStudentStatus from './EditStudentStatus';
import { cn } from '@/lib/utils';

const getStatusBadge = (status: string | null) => {
  if (!status || status === 'pending') {
    return <Badge variant="secondary" className="bg-orange-100 text-orange-700 hover:bg-orange-100">Pendente</Badge>;
  }
  if (status === 'approved' || status === 'concluido') {
    return <Badge className="bg-green-500 hover:bg-green-600">{status === 'concluido' ? 'Concluído' : 'Aprovado'}</Badge>;
  }
  if (status === 'rejected' || status === 'reprovado') {
    return <Badge variant="destructive">{status === 'reprovado' ? 'Reprovado' : 'Rejeitado'}</Badge>;
  }
  if (status === 'em_curso') {
    return <Badge className="bg-blue-500 hover:bg-blue-600">Em Curso</Badge>;
  }
  return <Badge variant="outline">N/A</Badge>;
};

const StudentCrmTable: React.FC = () => {
  const [students, setStudents] = useState<EnrollmentData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState<EnrollmentData | null>(null);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('enrollments')
        .select(`
            id, student_code, full_name, category, payment_status,
            theoretical_exam_status, theoretical_exam_date, theoretical_exam_score,
            practical_exam_status, practical_exam_date, practical_exam_score,
            final_status
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setStudents(data as EnrollmentData[]);
    } catch (error) {
      console.error('Error fetching students:', error);
      toast.error("Erro ao carregar a lista de alunos.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEdit = (student: EnrollmentData) => {
    setSelectedStudent(student);
    setIsModalOpen(true);
  };

  const handleUpdate = (updatedEnrollment: EnrollmentData) => {
    setStudents(prev => 
      prev.map(s => s.id === updatedEnrollment.id ? updatedEnrollment : s)
    );
    setSelectedStudent(updatedEnrollment);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-40">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div className="text-center p-10 bg-card rounded-lg shadow">
        <p className="text-lg text-muted-foreground">Nenhum aluno encontrado.</p>
      </div>
    );
  }

  return (
    <>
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
            {students.map((student) => (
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
            ))}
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