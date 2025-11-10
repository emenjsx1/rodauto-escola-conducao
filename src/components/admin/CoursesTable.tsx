import React, { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Loader2, Edit, Trash2, PlusCircle, CheckCircle, XCircle } from 'lucide-react';
import { useCourses, Course } from '@/hooks/use-courses';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import CourseForm, { CourseFormData } from './CourseForm';
import { Badge } from '@/components/ui/badge';

const CoursesTable: React.FC = () => {
  const { courses, isLoading, refetch } = useCourses();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | undefined>(undefined);

  const handleSave = async (data: CourseFormData) => {
    setIsSubmitting(true);
    try {
      if (editingCourse) {
        // Update
        const { error } = await supabase
          .from('courses')
          .update(data)
          .eq('id', editingCourse.id);
        
        if (error) throw error;
        toast.success("Curso atualizado com sucesso!");
      } else {
        // Insert
        const { error } = await supabase
          .from('courses')
          .insert(data);
        
        if (error) throw error;
        toast.success("Curso adicionado com sucesso!");
      }
      
      refetch();
      setIsModalOpen(false);
      setEditingCourse(undefined);
    } catch (error) {
      console.error('Erro ao salvar curso:', error);
      toast.error("Erro ao salvar o curso. Verifique se a Categoria já existe.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Tem certeza que deseja deletar este curso? Isso pode afetar inscrições existentes.")) return;

    try {
      const { error } = await supabase
        .from('courses')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success("Curso deletado com sucesso!");
      refetch();
    } catch (error) {
      console.error('Erro ao deletar curso:', error);
      toast.error("Erro ao deletar o curso.");
    }
  };

  const handleOpenModal = (course?: Course) => {
    setEditingCourse(course);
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
            <PlusCircle className="h-4 w-4 mr-2" /> Adicionar Novo Curso
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[800px]">
          <DialogHeader>
            <DialogTitle>{editingCourse ? `Editar Curso: ${editingCourse.label}` : 'Adicionar Novo Curso'}</DialogTitle>
            <DialogDescription>
                {editingCourse ? 'Altere os detalhes e o status de atividade do curso.' : 'Preencha os detalhes para adicionar um novo curso à lista de ofertas.'}
            </DialogDescription>
          </DialogHeader>
          <CourseForm 
            initialData={editingCourse}
            onSubmit={handleSave}
            isSubmitting={isSubmitting}
          />
        </DialogContent>
      </Dialog>

      <div className="overflow-x-auto border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[80px]">Cat.</TableHead>
              <TableHead>Rótulo</TableHead>
              <TableHead className="w-[120px]">Preço</TableHead>
              <TableHead className="w-[100px]">Duração</TableHead>
              <TableHead className="w-[100px] text-center">Status</TableHead>
              <TableHead className="w-[150px] text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {courses.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  Nenhum curso cadastrado.
                </TableCell>
              </TableRow>
            ) : (
              courses.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-bold text-primary">{c.category}</TableCell>
                  <TableCell className="max-w-xs truncate">{c.label}</TableCell>
                  <TableCell>{c.price.toLocaleString('pt-MZ')} MZN</TableCell>
                  <TableCell>{c.duration_months} meses</TableCell>
                  <TableCell className="text-center">
                    {c.is_active ? (
                      <Badge className="bg-green-500 hover:bg-green-600 flex items-center justify-center">
                        <CheckCircle className="h-3 w-3 mr-1" /> Ativo
                      </Badge>
                    ) : (
                      <Badge variant="destructive" className="flex items-center justify-center">
                        <XCircle className="h-3 w-3 mr-1" /> Inativo
                      </Badge>
                    )}
                  </TableCell>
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

export default CoursesTable;