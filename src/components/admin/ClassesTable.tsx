import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Loader2, Edit, PlusCircle, Calendar as CalendarIcon, Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import ClassForm, { ClassFormData } from './ClassForm';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ClassData } from '@/hooks/use-student-classes';

// Tipo de registro na tabela (incluindo dados do aluno para exibição)
interface ClassRecord extends ClassData {
    full_name: string;
    student_code: string;
    category: string;
    theoretical_classes_count: number; // Adicionado
}

const getClassStatusBadge = (status: ClassData['status']) => {
  switch (status) {
    case 'concluida':
      return <Badge className="bg-green-500 hover:bg-green-600">Concluída</Badge>;
    case 'cancelada':
      return <Badge variant="destructive">Cancelada</Badge>;
    case 'agendada':
    default:
      return <Badge variant="secondary" className="bg-orange-100 text-orange-700 hover:bg-orange-100">Agendada</Badge>;
  }
};

const ClassesTable: React.FC = () => {
  const [classes, setClasses] = useState<ClassRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassRecord | undefined>(undefined);

  useEffect(() => {
    fetchClasses();
  }, []);

  const fetchClasses = async () => {
    setIsLoading(true);
    try {
      // Busca aulas e faz JOIN com a tabela enrollments para obter nome, código e CATEGORIA do aluno
      const { data: classesData, error: classesError } = await supabase
        .from('classes')
        .select(`
            *,
            enrollments (full_name, student_code, category)
        `)
        .order('class_date', { ascending: true });

      if (classesError) throw classesError;

      const enrollmentIds = classesData.map(c => c.enrollment_id);
      
      // Busca a contagem de aulas concluídas para todos os alunos envolvidos
      const { data: allClasses, error: allClassesError } = await supabase
        .from('classes')
        .select('enrollment_id, class_type, status')
        .in('enrollment_id', enrollmentIds)
        .eq('status', 'concluida');

      if (allClassesError) throw allClassesError;

      const theoreticalCounts = allClasses.reduce((acc, c) => {
          if (c.class_type === 'teorica') {
              acc[c.enrollment_id] = (acc[c.enrollment_id] || 0) + 1;
          }
          return acc;
      }, {} as Record<string, number>);


      // Mapeia os dados para o formato ClassRecord
      const records: ClassRecord[] = classesData.map((item: any) => ({
        ...item,
        full_name: item.enrollments.full_name,
        student_code: item.enrollments.student_code,
        category: item.enrollments.category,
        theoretical_classes_count: theoreticalCounts[item.enrollment_id] || 0, // Adicionando a contagem
      }));

      setClasses(records);
    } catch (error) {
      console.error('Erro ao carregar aulas:', error);
      toast.error("Erro ao carregar a lista de aulas.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async (data: ClassFormData) => {
    setIsSubmitting(true);
    
    // Prepara a data para o formato ISO string
    const payload = {
        ...data,
        class_date: data.class_date.toISOString(),
    };

    try {
      if (editingClass) {
        // Update
        const { error } = await supabase
          .from('classes')
          .update(payload)
          .eq('id', editingClass.id);
        
        if (error) throw error;
        toast.success("Aula atualizada com sucesso!");
      } else {
        // Insert
        const { error } = await supabase
          .from('classes')
          .insert(payload);
        
        if (error) throw error;
        toast.success("Aula agendada com sucesso!");
      }
      
      fetchClasses();
      setIsModalOpen(false);
      setEditingClass(undefined);
    } catch (error) {
      console.error('Erro ao salvar aula:', error);
      toast.error("Erro ao salvar a aula. Verifique o ID da inscrição.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Tem certeza que deseja deletar esta aula? Esta ação é irreversível.")) return;

    try {
      const { error } = await supabase
        .from('classes')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success("Aula deletada com sucesso!");
      fetchClasses();
    } catch (error) {
      console.error('Erro ao deletar aula:', error);
      toast.error("Erro ao deletar a aula.");
    }
  };

  const handleOpenModal = (classRecord?: ClassRecord) => {
    setEditingClass(classRecord);
    setIsModalOpen(true);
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
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogTrigger asChild>
          <Button onClick={() => handleOpenModal(undefined)}>
            <PlusCircle className="h-4 w-4 mr-2" /> Agendar Nova Aula
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle>{editingClass ? 'Editar Aula' : 'Agendar Nova Aula'}</DialogTitle>
            <DialogDescription>
                {editingClass ? 'Altere os detalhes da aula agendada.' : 'Preencha os detalhes para agendar uma nova aula para o aluno.'}
            </DialogDescription>
          </DialogHeader>
          <ClassForm 
            initialData={editingClass}
            onSubmit={handleSave}
            isSubmitting={isSubmitting}
            onClose={() => setIsModalOpen(false)}
            onDelete={editingClass ? handleDelete : undefined} // Passa a função de delete
          />
        </DialogContent>
      </Dialog>

      <div className="overflow-x-auto border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Data/Hora</TableHead>
              <TableHead>Aluno</TableHead>
              <TableHead>Código</TableHead>
              <TableHead>Cat.</TableHead>
              <TableHead className="text-center">Aulas T. Concluídas</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Tópico</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[150px] text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {classes.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center text-muted-foreground">
                  Nenhuma aula agendada.
                </TableCell>
              </TableRow>
            ) : (
              classes.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">
                    {format(new Date(c.class_date), 'dd/MM/yyyy HH:mm', { locale: ptBR })}
                  </TableCell>
                  <TableCell>{c.full_name}</TableCell>
                  <TableCell className="font-mono text-sm">{c.student_code}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">Cat. {c.category}</Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant={c.theoretical_classes_count >= 40 ? 'success' : 'destructive'}>
                        {c.theoretical_classes_count}/40
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={c.class_type === 'teorica' ? 'default' : 'outline'} className={c.class_type === 'pratica' ? 'bg-green-100 text-green-800 hover:bg-green-100' : ''}>
                        {c.class_type === 'teorica' ? 'Teórica' : 'Prática'}
                    </Badge>
                  </TableCell>
                  <TableCell>{c.topic}</TableCell>
                  <TableCell>{getClassStatusBadge(c.status)}</TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleOpenModal(c)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      onClick={() => handleDelete(c.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default ClassesTable;