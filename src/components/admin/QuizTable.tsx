import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Loader2, Edit, Trash2, PlusCircle, CheckCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { useQuizQuestions, QuizQuestion } from '@/hooks/use-quiz-questions';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import QuizForm, { QuizFormData } from './QuizForm';
import { Badge } from '@/components/ui/badge';

const PAGE_SIZE = 10;

const QuizTable: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<QuizQuestion | undefined>(undefined);
  
  // Estados de Paginação
  const [currentPage, setCurrentPage] = useState(0);
  
  // Usamos o hook com paginação
  const { questions, isLoading, refetch, totalCount } = useQuizQuestions(undefined, currentPage, PAGE_SIZE);

  const handleSave = async (data: QuizFormData) => {
    setIsSubmitting(true);
    try {
      if (editingQuestion) {
        // Update
        const { error } = await supabase
          .from('quiz_questions')
          .update(data)
          .eq('id', editingQuestion.id);
        
        if (error) throw error;
        toast.success("Pergunta atualizada com sucesso!");
      } else {
        // Insert
        const { error } = await supabase
          .from('quiz_questions')
          .insert(data);
        
        if (error) throw error;
        toast.success("Pergunta adicionada com sucesso!");
      }
      
      refetch();
      setIsModalOpen(false);
      setEditingQuestion(undefined);
    } catch (error) {
      console.error('Erro ao salvar pergunta:', error);
      toast.error("Erro ao salvar a pergunta.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Tem certeza que deseja deletar esta pergunta?")) return;

    try {
      const { error } = await supabase
        .from('quiz_questions')
        .delete()
        .eq('id', id);

      if (error) throw error;
      toast.success("Pergunta deletada com sucesso!");
      refetch();
    } catch (error) {
      console.error('Erro ao deletar pergunta:', error);
      toast.error("Erro ao deletar a pergunta.");
    }
  };

  const handleOpenModal = (question?: QuizQuestion) => {
    setEditingQuestion(question);
    setIsModalOpen(true);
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
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogTrigger asChild>
          <Button onClick={() => handleOpenModal(undefined)}>
            <PlusCircle className="h-4 w-4 mr-2" /> Adicionar Nova Pergunta
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[800px]">
          <DialogHeader>
            <DialogTitle>{editingQuestion ? 'Editar Pergunta' : 'Adicionar Nova Pergunta'}</DialogTitle>
          </DialogHeader>
          <QuizForm 
            initialData={editingQuestion}
            onSubmit={handleSave}
            isSubmitting={isSubmitting}
          />
        </DialogContent>
      </Dialog>

      <div className="overflow-x-auto border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">ID</TableHead>
              <TableHead>Pergunta</TableHead>
              <TableHead className="w-[100px]">Categoria</TableHead>
              <TableHead className="w-[120px] text-center">Correta</TableHead>
              <TableHead className="w-[150px] text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {questions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                  Nenhuma pergunta cadastrada.
                </TableCell>
              </TableRow>
            ) : (
              questions.map((q) => (
                <TableRow key={q.id}>
                  <TableCell className="text-xs text-muted-foreground">{q.id.substring(0, 4)}...</TableCell>
                  <TableCell className="max-w-xs truncate">{q.question_text}</TableCell>
                  <TableCell><Badge variant="secondary">Cat. {q.category}</Badge></TableCell>
                  <TableCell className="text-center font-semibold text-green-600 flex items-center justify-center">
                    <CheckCircle className="h-4 w-4 mr-1" /> {q.correct_option}
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleOpenModal(q)}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      onClick={() => handleDelete(q.id)}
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
      
      {/* Paginação */}
      <div className="flex items-center justify-between mt-4">
        <p className="text-sm text-muted-foreground">
            Página {currentPage + 1} de {totalPages} ({totalCount} total)
        </p>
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
      </div>
    </div>
  );
};

export default QuizTable;