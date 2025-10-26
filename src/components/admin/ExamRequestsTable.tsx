import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, Eye, Send, Clock, CheckCircle, XCircle } from 'lucide-react';
import { format, isSameDay } from 'date-fns';
import DataTableFilters from './DataTableFilters';
import { ExamRequest } from '@/hooks/use-exam-requests';
import { EnrollmentData } from '@/hooks/use-student-enrollment';
import ExamRequestModal from './ExamRequestModal';

// Tipo de registro na tabela (incluindo dados do aluno e contagem de aulas)
interface RequestRecord extends ExamRequest {
    enrollment: EnrollmentData & { 
        theoretical_classes_count: number; 
        practical_classes_count: number;
        email: string;
    };
}

const getRequestStatusBadge = (status: ExamRequest['status']) => {
  switch (status) {
    case 'approved':
      return <Badge variant="success">Aprovado</Badge>;
    case 'rejected':
      return <Badge variant="destructive">Recusado</Badge>;
    case 'pending':
    default:
      return <Badge variant="warning">Pendente</Badge>;
  }
};

const ExamRequestsTable: React.FC = () => {
  const [allRequests, setAllRequests] = useState<RequestRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<RequestRecord | null>(null);
  
  // Estados de Filtro
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    setIsLoading(true);
    try {
      // Busca pedidos de exame e faz JOIN com enrollments e classes (para contagem)
      const { data: requestsData, error: requestsError } = await supabase
        .from('exam_requests')
        .select(`
            *,
            enrollment:enrollments (
                *,
                email,
                classes(class_type, status)
            )
        `)
        .order('request_date', { ascending: false });

      if (requestsError) throw requestsError;

      const records: RequestRecord[] = requestsData.map((req: any) => {
        const theoreticalCount = req.enrollment.classes.filter((c: any) => c.class_type === 'teorica' && c.status === 'concluida').length;
        const practicalCount = req.enrollment.classes.filter((c: any) => c.class_type === 'pratica' && c.status === 'concluida').length;
        
        return {
            ...req,
            enrollment: {
                ...req.enrollment,
                theoretical_classes_count: theoreticalCount,
                practical_classes_count: practicalCount,
            }
        };
      });

      setAllRequests(records);
    } catch (error) {
      console.error('Error fetching exam requests:', error);
      toast.error("Erro ao carregar pedidos de exame.");
    } finally {
      setIsLoading(false);
    }
  };

  const filteredRequests = useMemo(() => {
    let filtered = allRequests;
    const lowerCaseSearch = searchTerm.toLowerCase();

    if (lowerCaseSearch) {
      filtered = filtered.filter(r => 
        r.enrollment.full_name.toLowerCase().includes(lowerCaseSearch) ||
        r.enrollment.student_code.toLowerCase().includes(lowerCaseSearch)
      );
    }

    if (dateFilter) {
      filtered = filtered.filter(r => 
        isSameDay(new Date(r.request_date), dateFilter)
      );
    }

    return filtered;
  }, [allRequests, searchTerm, dateFilter]);

  const handleOpenModal = (request: RequestRecord) => {
    setSelectedRequest(request);
    setIsModalOpen(true);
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

  return (
    <div className="space-y-6">
      <DataTableFilters
        searchTerm={searchTerm}
        onSearchChange={setSearchTerm}
        dateFilter={dateFilter}
        onDateFilterChange={setDateFilter}
        placeholder="Pesquisar por nome ou código do aluno..."
        onClear={handleClearFilters}
      />

      <div className="overflow-x-auto border rounded-lg">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Aluno</TableHead>
              <TableHead>Código</TableHead>
              <TableHead>Tipo de Exame</TableHead>
              <TableHead>Data Sugerida</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Data Agendada</TableHead>
              <TableHead className="w-[100px] text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRequests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  Nenhum pedido de exame encontrado.
                </TableCell>
              </TableRow>
            ) : (
              filteredRequests.map((req) => (
                <TableRow key={req.id}>
                  <TableCell>{req.enrollment.full_name}</TableCell>
                  <TableCell className="font-mono text-sm">{req.enrollment.student_code}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{req.exam_type === 'teorico' ? 'Teórico' : 'Prático'}</Badge>
                  </TableCell>
                  <TableCell>
                    {req.suggested_date ? format(new Date(req.suggested_date), 'dd/MM/yyyy') : 'N/A'}
                  </TableCell>
                  <TableCell>{getRequestStatusBadge(req.status)}</TableCell>
                  <TableCell>
                    {req.scheduled_date ? format(new Date(req.scheduled_date), 'dd/MM/yyyy') : 'N/A'}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button 
                      variant="outline" 
                      size="sm" 
                      onClick={() => handleOpenModal(req)}
                      disabled={req.status !== 'pending'}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      {req.status === 'pending' ? 'Gerenciar' : 'Ver'}
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      
      {selectedRequest && (
        <ExamRequestModal
          request={selectedRequest}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onUpdate={fetchRequests}
        />
      )}
    </div>
  );
};

export default ExamRequestsTable;