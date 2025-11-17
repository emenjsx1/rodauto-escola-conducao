import React, { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle, XCircle, Eye, ChevronLeft, ChevronRight, Phone, Mail } from 'lucide-react';
import { format, isSameDay } from 'date-fns';
import { cn } from '@/lib/utils';
import DataTableFilters from './DataTableFilters';
import { sendNotificationEmail } from '@/integrations/supabase/functions';
import { getTemplateContent } from '@/lib/email-templates';

interface Enrollment {
  id: string;
  student_code: string;
  full_name: string;
  category: string;
  total_price: number;
  amount_paid: number;
  payment_method: string | null;
  payment_status: 'pending' | 'approved' | 'rejected' | 'review';
  payment_receipt_url: string | null;
  created_at: string;
  email: string;
  payment_option: 'total' | 'parcelas';
  phone: string;
}

const getStatusBadge = (record: Enrollment) => {
  const remaining = record.total_price - record.amount_paid;
  
  if (remaining <= 0) {
    return <Badge variant="success">Pago Total</Badge>;
  }
  
  if (record.payment_status === 'review') {
    return <Badge variant="warning" className="bg-blue-100 text-blue-700 hover:bg-blue-100">2ª Parcela em Revisão</Badge>;
  }

  // Se remaining > 0 e status é 'approved' (1ª parcela aprovada)
  return <Badge variant="partial" className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">2ª Parcela Pendente</Badge>;
};

const PAGE_SIZE = 10;

interface InstallmentPaymentTableProps {
    onUpdate: () => void;
}

const InstallmentPaymentTable: React.FC<InstallmentPaymentTableProps> = ({ onUpdate }) => {
  const [allEnrollments, setAllEnrollments] = useState<Enrollment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState<string | null>(null);
  
  // Estados de Paginação e Filtro
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [isFiltering, setIsFiltering] = useState(false);

  const fetchEnrollments = async (page: number, search: string, date: Date | undefined) => {
    setIsLoading(true);
    const offset = page * PAGE_SIZE;
    
    try {
      // Busca inscrições com pagamento parcelado, onde o valor pago é menor que o total
      let query = supabase
        .from('enrollments')
        .select('*, email, phone', { count: 'exact' })
        .eq('payment_option', 'parcelas')
        .lt('amount_paid', 'total_price') // amount_paid < total_price
        .order('created_at', { ascending: false });

      // Se houver filtro de texto ou data, buscamos todos para filtrar no cliente
      if (search || date) {
        setIsFiltering(true);
        query = supabase
            .from('enrollments')
            .select('*, email, phone')
            .eq('payment_option', 'parcelas')
            .lt('amount_paid', 'total_price')
            .order('created_at', { ascending: false });
      } else {
        // Paginação eficiente no servidor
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
        finalCount = finalData.length;
        
        // Paginação no cliente após a filtragem
        const clientOffset = page * PAGE_SIZE;
        finalData = finalData.slice(clientOffset, clientOffset + PAGE_SIZE);
      }
      
      setAllEnrollments(finalData);
      setTotalCount(finalCount);
      
    } catch (error) {
      console.error('Error fetching installment payment enrollments:', error);
      toast.error("Erro ao carregar parcelas pendentes.");
    } finally {
      setIsLoading(false);
    }
  };

  // Função para enviar lembrete de 2ª parcela
  const handleSendReminder = async (enrollment: Enrollment) => {
    setIsUpdating(enrollment.id);
    
    try {
        const details = {
            id: enrollment.id,
            full_name: enrollment.full_name,
            email: enrollment.email,
            payment_option: enrollment.payment_option,
            total_price: enrollment.total_price,
            amount_paid: enrollment.amount_paid,
            studentCode: enrollment.student_code,
        };
        
        const { subject, message } = getTemplateContent('second_installment_reminder', details);
        
        if (!subject || !message) {
            toast.error("Erro: Template de e-mail não encontrado.");
            return;
        }

        const emailSuccess = await sendNotificationEmail({
            to: enrollment.email,
            subject: subject,
            body: message,
        });

        if (emailSuccess) {
            toast.success(`Lembrete de 2ª parcela enviado para ${enrollment.full_name}!`);
        } else {
            toast.error("Falha ao enviar o e-mail de lembrete.");
        }

    } catch (error) {
        console.error('Error sending installment reminder:', error);
        toast.error("Erro ao enviar lembrete.");
    } finally {
        setIsUpdating(null);
    }
  };

  const handleDownloadFile = (filePath: string) => {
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
      console.error(`Error generating download URL:`, error);
      toast.error(`Erro ao gerar link de download do comprovante.`);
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

  return (
    <div className="space-y-6">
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

      <div className="overflow-x-auto border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nome / Telefone</TableHead>
              <TableHead>Cat.</TableHead>
              <TableHead className="text-right">Valor Pago (1ª)</TableHead>
              <TableHead className="text-right">Valor Pendente (2ª)</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-center">Comprovante</TableHead>
              <TableHead className="w-[150px] text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {allEnrollments.length === 0 ? (
                <TableRow>
                    <TableCell colSpan={8} className="h-24 text-center text-muted-foreground">
                        Nenhum aluno com 2ª parcela pendente.
                    </TableCell>
                </TableRow>
            ) : (
                allEnrollments.map((enrollment) => {
                    const remainingAmount = enrollment.total_price - enrollment.amount_paid;
                    
                    return (
                        <TableRow key={enrollment.id}>
                            <TableCell className="font-medium">{enrollment.student_code}</TableCell>
                            <TableCell>
                                <p className="font-semibold">{enrollment.full_name}</p>
                                <a 
                                    href={`tel:${enrollment.phone}`} 
                                    className="text-xs text-muted-foreground flex items-center hover:text-primary transition-colors"
                                    title={`Ligar para ${enrollment.phone}`}
                                >
                                    <Phone className="h-3 w-3 mr-1" /> {enrollment.phone}
                                </a>
                            </TableCell>
                            <TableCell>Cat. {enrollment.category}</TableCell>
                            <TableCell className="text-right font-semibold text-success">
                                {enrollment.amount_paid.toLocaleString('pt-MZ')} MZN
                            </TableCell>
                            <TableCell className="text-right font-semibold text-destructive">
                                {remainingAmount.toLocaleString('pt-MZ')} MZN
                            </TableCell>
                            <TableCell>{getStatusBadge(enrollment)}</TableCell>
                            <TableCell className="text-center">
                                {enrollment.payment_receipt_url && (
                                    <Button 
                                        variant="outline" 
                                        size="icon" 
                                        onClick={() => handleDownloadFile(enrollment.payment_receipt_url!)}
                                        title="Ver Comprovante (Último Enviado)"
                                    >
                                        <Eye className="h-4 w-4" />
                                    </Button>
                                )}
                            </TableCell>
                            <TableCell className="text-right">
                                <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={() => handleSendReminder(enrollment)}
                                    disabled={isUpdating === enrollment.id}
                                >
                                    {isUpdating === enrollment.id ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Mail className="h-4 w-4 mr-2" />}
                                    Lembrete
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

export default InstallmentPaymentTable;