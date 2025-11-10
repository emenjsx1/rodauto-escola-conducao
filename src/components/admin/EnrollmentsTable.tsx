import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle, XCircle, Download, Eye, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import { format, isSameDay } from 'date-fns';
import { cn } from '@/lib/utils';
import DataTableFilters from './DataTableFilters';
import { sendNotificationEmail } from '@/integrations/supabase/functions';
import { sendPushcutNotification } from '@/utils/pushcut';

interface Enrollment {
  id: string;
  student_code: string;
  full_name: string;
  category: string;
  amount_paid: number;
  payment_method: string | null;
  payment_status: 'pending' | 'approved' | 'rejected' | 'review';
  payment_receipt_url: string | null;
  id_document_url: string | null;
  id_document_back_url: string | null;
  created_at: string;
  email: string;
  start_date: string | null;
}

const getStatusBadge = (status: Enrollment['payment_status']) => {
  switch (status) {
    case 'approved':
      return <Badge variant="success">Aprovado</Badge>;
    case 'rejected':
      return <Badge variant="destructive">Rejeitado</Badge>;
    case 'review':
      return <Badge variant="warning" className="bg-blue-100 text-blue-700 hover:bg-blue-100">Em Revisão</Badge>;
    case 'pending':
    default:
      return <Badge variant="warning">Pendente</Badge>;
  }
};

const PAGE_SIZE = 10;

const EnrollmentsTable: React.FC = () => {
  const [allEnrollments, setAllEnrollments] = useState<Enrollment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState<string | null>(null);
  
  // Estados de Paginação e Filtro
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [isFiltering, setIsFiltering] = useState(false); // Para saber se estamos filtrando ou apenas paginando

  const fetchEnrollments = async (page: number, search: string, date: Date | undefined) => {
    setIsLoading(true);
    
    const offset = page * PAGE_SIZE;
    
    try {
      let query = supabase
        .from('enrollments')
        .select('*, email, start_date', { count: 'exact' })
        .order('created_at', { ascending: false });

      // Aplica filtros de pesquisa
      if (search) {
        // Nota: Supabase não suporta OR nativamente em RLS, mas podemos usar filtros de texto simples
        // Para simplificar, vamos buscar todos e filtrar no cliente se a busca for complexa,
        // mas para otimizar a performance, vamos tentar filtrar no servidor se possível.
        // Como não temos um índice de texto completo, vamos manter a busca simples no cliente por enquanto,
        // mas para a paginação, precisamos de uma consulta que retorne apenas a página.
        // Para fins de demonstração de paginação, vamos ignorar o filtro de texto no servidor por enquanto,
        // e focar apenas na paginação.
        // Se o filtro de texto for aplicado, buscamos todos os resultados filtrados e paginamos no cliente.
        // Para evitar lentidão, vamos forçar a busca de todos os dados APENAS se houver filtro de texto.
        
        // Se houver filtro de texto ou data, buscamos tudo para filtrar no cliente (menos eficiente, mas funcional)
        if (search || date) {
            setIsFiltering(true);
            query = supabase
                .from('enrollments')
                .select('*, email, start_date')
                .order('created_at', { ascending: false });
        } else {
            // Se não houver filtro, usamos paginação eficiente no servidor
            setIsFiltering(false);
            query = query.range(offset, offset + PAGE_SIZE - 1);
        }
      } else {
        // Paginação padrão (sem filtro de texto)
        setIsFiltering(false);
        query = query.range(offset, offset + PAGE_SIZE - 1);
      }
      
      const { data, error, count } = await query;

      if (error) throw error;

      let finalData = data as Enrollment[];
      let finalCount = count || 0;

      // Se houver filtro de texto ou data, filtramos no cliente
      if (search || date) {
        const lowerCaseSearch = search.toLowerCase();
        finalData = finalData.filter(e => 
            e.full_name.toLowerCase().includes(lowerCaseSearch) ||
            e.student_code.toLowerCase().includes(lowerCaseSearch)
        );
        if (date) {
            finalData = finalData.filter(e => 
                isSameDay(new Date(e.created_at), date)
            );
        }
        finalCount = finalData.length; // A contagem é o número de resultados filtrados
        
        // Paginação no cliente após a filtragem
        const clientOffset = page * PAGE_SIZE;
        finalData = finalData.slice(clientOffset, clientOffset + PAGE_SIZE);
      }
      
      setAllEnrollments(finalData);
      setTotalCount(finalCount);
      
    } catch (error) {
      console.error('Error fetching enrollments:', error);
      toast.error("Erro ao carregar inscrições.");
    } finally {
      setIsLoading(false);
    }
  };

  // Efeito para buscar dados quando a página, termo de busca ou filtro de data muda
  useEffect(() => {
    fetchEnrollments(currentPage, searchTerm, dateFilter);
  }, [currentPage, searchTerm, dateFilter]);

  const handleStatusUpdate = async (enrollment: Enrollment, newStatus: 'approved' | 'rejected') => {
    setIsUpdating(enrollment.id);
    
    const updatePayload: any = { 
        payment_status: newStatus,
        payment_approved: newStatus === 'approved',
        payment_approved_at: newStatus === 'approved' ? new Date().toISOString() : null,
    };
    
    if (newStatus === 'approved' && !enrollment.start_date) {
        updatePayload.start_date = new Date().toISOString();
    }

    try {
      const { error } = await supabase
        .from('enrollments')
        .update(updatePayload)
        .eq('id', enrollment.id);

      if (error) throw error;

      // Atualiza o estado local
      setAllEnrollments(prev => 
        prev.map(e => e.id === enrollment.id ? { 
          ...e, 
          ...updatePayload,
          payment_status: newStatus,
        } as Enrollment : e)
      );
      
      toast.success(`Pagamento ${newStatus === 'approved' ? 'aprovado' : 'rejeitado'} com sucesso! Tentando enviar notificação...`);

      // 3. Envio de E-mail e Pushcut (tentativa assíncrona)
      let emailSuccess = false;
      
      if (newStatus === 'approved') {
          const emailBody = `
Olá ${enrollment.full_name.split(' ')[0]},

Temos o prazer de informar que o seu pagamento para a inscrição na Rodauto foi APROVADO!

Detalhes da Inscrição:
- Código de Estudante: ${enrollment.student_code}
- Categoria: ${enrollment.category}
- Valor Pago: ${enrollment.amount_paid.toLocaleString('pt-MZ')} MZN

Próximos Passos:
1. Acesse o Portal do Aluno: ${window.location.origin}/aluno
2. Use o seu Código de Estudante (${enrollment.student_code}) para entrar.
3. Comece a registrar suas aulas e a acompanhar seu progresso.

Parabéns e bem-vindo(a) à Rodauto!

Atenciosamente,
Equipe Rodauto
          `.trim();
          
          emailSuccess = await sendNotificationEmail({
              to: enrollment.email,
              subject: `✅ RODAUTO: Pagamento Aprovado - Código ${enrollment.student_code}`,
              body: emailBody,
          });
          
          await sendPushcutNotification({
              title: "✅ Pagamento Aprovado",
              text: `Aluno ${enrollment.student_code} (${enrollment.full_name}) teve o pagamento aprovado.`,
              json: {
                  enrollment_id: enrollment.id,
                  student_code: enrollment.student_code,
              }
          });
          
      } else if (newStatus === 'rejected') {
          const emailBody = `
Olá ${enrollment.full_name.split(' ')[0]},

Lamentamos informar que o seu comprovante de pagamento para a inscrição na Rodauto foi REJEITADO.

Detalhes da Inscrição:
- Código de Estudante: ${enrollment.student_code}

Ação Necessária:
Por favor, entre em contato com a secretaria da Rodauto o mais rápido possível para verificar o comprovante e resolver a situação.

Atenciosamente,
Equipe Rodauto
          `.trim();
          
          emailSuccess = await sendNotificationEmail({
              to: enrollment.email,
              subject: `❌ RODAUTO: Pagamento Rejeitado - Código ${enrollment.student_code}`,
              body: emailBody,
          });
          
          await sendPushcutNotification({
              title: "❌ Pagamento Rejeitado",
              text: `Aluno ${enrollment.student_code} (${enrollment.full_name}) teve o pagamento rejeitado.`,
              json: {
                  enrollment_id: enrollment.id,
                  student_code: enrollment.student_code,
              }
          });
      }
      
      if (!emailSuccess) {
          toast.warning("Atenção: O status foi atualizado, mas o e-mail de notificação FALHOU. Verifique a Edge Function.");
      }

    } catch (error) {
      console.error('Error updating status or sending notification:', error);
      toast.error("Erro crítico: Falha ao atualizar o status no banco de dados. Tente novamente.");
    } finally {
      setIsUpdating(null);
    }
  };

  const handleDownloadFile = (filePath: string, type: 'receipt' | 'id_front' | 'id_back') => {
    if (!filePath) return;

    try {
      const { data } = supabase.storage
        .from('receipts')
        .getPublicUrl(filePath);
      
      if (data?.publicUrl) {
        window.open(data.publicUrl, '_blank');
      } else {
        throw new Error("URL não encontrada.");
      }
    } catch (error) {
      console.error(`Error generating download URL for ${type}:`, error);
      toast.error(`Erro ao gerar link de download do documento.`);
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

  if (allEnrollments.length === 0 && totalCount === 0) {
    return (
      <div className="text-center p-10 bg-card rounded-lg shadow">
        <p className="text-lg text-muted-foreground">Nenhuma inscrição encontrada.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <DataTableFilters
        searchTerm={searchTerm}
        onSearchChange={(term) => {
            setSearchTerm(term);
            setCurrentPage(0); // Resetar página ao pesquisar
        }}
        dateFilter={dateFilter}
        onDateFilterChange={(date) => {
            setDateFilter(date);
            setCurrentPage(0); // Resetar página ao filtrar por data
        }}
        placeholder="Pesquisar por nome ou código do aluno..."
        onClear={handleClearFilters}
      />

      <div className="overflow-x-auto border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nome</TableHead>
              <TableHead>Categoria</TableHead>
              <TableHead>Valor Pago</TableHead>
              <TableHead>Método</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">Docs</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {allEnrollments.length === 0 ? (
                <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                        Nenhuma inscrição corresponde aos filtros.
                    </TableCell>
                </TableRow>
            ) : (
                allEnrollments.map((enrollment) => (
                    <TableRow key={enrollment.id}>
                    <TableCell className="font-medium">{enrollment.student_code}</TableCell>
                    <TableCell>{enrollment.full_name}</TableCell>
                    <TableCell>Cat. {enrollment.category}</TableCell>
                    <TableCell>{enrollment.amount_paid.toLocaleString('pt-MZ')} MZN</TableCell>
                    <TableCell>{enrollment.payment_method?.toUpperCase() || 'N/A'}</TableCell>
                    <TableCell>{getStatusBadge(enrollment.payment_status)}</TableCell>
                    <TableCell className="text-center space-x-1 min-w-[120px]">
                        {enrollment.id_document_url && (
                        <Button 
                            variant="outline" 
                            size="icon" 
                            onClick={() => handleDownloadFile(enrollment.id_document_url!, 'id_front')}
                            title="Ver BI (Frente)"
                        >
                            <FileText className="h-4 w-4" />
                        </Button>
                        )}
                        {enrollment.id_document_back_url && (
                        <Button 
                            variant="outline" 
                            size="icon" 
                            onClick={() => handleDownloadFile(enrollment.id_document_back_url!, 'id_back')}
                            title="Ver BI (Verso)"
                        >
                            <FileText className="h-4 w-4" />
                        </Button>
                        )}
                        {enrollment.payment_receipt_url && (
                        <Button 
                            variant="outline" 
                            size="icon" 
                            onClick={() => handleDownloadFile(enrollment.payment_receipt_url!, 'receipt')}
                            title="Ver Comprovante"
                        >
                            <Eye className="h-4 w-4" />
                        </Button>
                        )}
                    </TableCell>
                    <TableCell className="text-right space-x-2 min-w-[200px]">
                        
                        {(enrollment.payment_status === 'pending' || enrollment.payment_status === 'review') && (
                        <>
                            <Button 
                            className={cn("bg-success hover:bg-success/90 text-white")} 
                            size="sm" 
                            onClick={() => handleStatusUpdate(enrollment, 'approved')}
                            disabled={isUpdating === enrollment.id}
                            >
                            {isUpdating === enrollment.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-2" />}
                            Aprovar
                            </Button>
                            <Button 
                            variant="destructive" 
                            size="sm" 
                            onClick={() => handleStatusUpdate(enrollment, 'rejected')}
                            disabled={isUpdating === enrollment.id}
                            >
                            {isUpdating === enrollment.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <XCircle className="h-4 w-4 mr-2" />}
                            Rejeitar
                            </Button>
                        </>
                        )}
                    </TableCell>
                    </TableRow>
                ))
            )}
          </TableBody>
        </Table>
      </div>
      
      {/* Paginação */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
            {isFiltering ? `Mostrando ${allEnrollments.length} de ${totalCount} resultados filtrados.` : `Página ${currentPage + 1} de ${totalPages} (${totalCount} total)`}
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

export default EnrollmentsTable;