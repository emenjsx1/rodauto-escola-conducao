import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Loader2, Eye, Send, Clock, CheckCircle, XCircle, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { format, isSameDay } from 'date-fns';
import DataTableFilters from './DataTableFilters';
import { ExamRequest } from '@/hooks/use-exam-requests';
import { EnrollmentData } from '@/hooks/use-student-enrollment';
import ExamRequestModal from './ExamRequestModal';
import CreateExamModal from './CreateExamModal';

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

const PAGE_SIZE = 10;

const ExamRequestsTable: React.FC = () => {
  const [allRequests, setAllRequests] = useState<RequestRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<RequestRecord | null>(null);
  const [isCreateExamModalOpen, setIsCreateExamModalOpen] = useState(false);
  const [selectedEnrollment, setSelectedEnrollment] = useState<(EnrollmentData & { email: string; total_price: number; amount_paid: number; start_date: string | null }) | null>(null);
  const [studentSearchTerm, setStudentSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState<(EnrollmentData & { email: string; total_price: number; amount_paid: number; start_date: string | null })[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  
  // Estados de Paginação e Filtro
  const [searchTerm, setSearchTerm] = useState('');
  const [dateFilter, setDateFilter] = useState<Date | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [isFiltering, setIsFiltering] = useState(false);

  useEffect(() => {
    fetchRequests(currentPage, searchTerm, dateFilter);
  }, [currentPage, searchTerm, dateFilter]);

  const fetchRequests = async (page: number, search: string, date: Date | undefined) => {
    setIsLoading(true);
    const offset = page * PAGE_SIZE;

    try {
      let query = supabase
        .from('exam_requests')
        .select(`
            *,
            enrollment:enrollments (
                *,
                email
            )
        `, { count: 'exact' })
        .order('request_date', { ascending: false });

      // Se houver filtro de texto ou data, buscamos todos para filtrar no cliente
      if (search || date) {
        setIsFiltering(true);
        query = supabase
            .from('exam_requests')
            .select(`
                *,
                enrollment:enrollments (
                    *,
                    email
                )
            `)
            .order('request_date', { ascending: false });
      } else {
        // Paginação eficiente no servidor
        setIsFiltering(false);
        query = query.range(offset, offset + PAGE_SIZE - 1);
      }
      
      const { data: requestsData, error: requestsError, count } = await query;

      if (requestsError) throw requestsError;

      let finalRequests = requestsData as any[];
      let finalCount = count || 0;

      // 1. Filtragem no cliente (se necessário)
      if (search || date) {
        const lowerCaseSearch = search.toLowerCase();
        finalRequests = finalRequests.filter((r: any) => 
            r.enrollment.full_name.toLowerCase().includes(lowerCaseSearch) ||
            r.enrollment.student_code.toLowerCase().includes(lowerCaseSearch)
        );
        if (date) {
            finalRequests = finalRequests.filter((r: any) => 
                isSameDay(new Date(r.request_date), date)
            );
        }
        finalCount = finalRequests.length;
        
        // Paginação no cliente após a filtragem
        finalRequests = finalRequests.slice(offset, offset + PAGE_SIZE);
      }
      
      // 2. Buscar contagem de aulas APENAS para os alunos na página atual
      const enrollmentIds = finalRequests.map((r: any) => r.enrollment_id);
      
      let theoreticalCounts: Record<string, number> = {};
      let practicalCounts: Record<string, number> = {};

      if (enrollmentIds.length > 0) {
          const { data: classesData, error: classesError } = await supabase
              .from('classes')
              .select('enrollment_id, class_type, status')
              .in('enrollment_id', enrollmentIds)
              .eq('status', 'concluida');

          if (classesError) throw classesError;

          classesData.forEach(c => {
              if (c.class_type === 'teorica') {
                  theoreticalCounts[c.enrollment_id] = (theoreticalCounts[c.enrollment_id] || 0) + 1;
              } else if (c.class_type === 'pratica') {
                  practicalCounts[c.enrollment_id] = (practicalCounts[c.enrollment_id] || 0) + 1;
              }
          });
      }

      // 3. Combinar dados
      const records: RequestRecord[] = finalRequests.map((req: any) => ({
        ...req,
        enrollment: {
            ...req.enrollment,
            theoretical_classes_count: theoreticalCounts[req.enrollment_id] || 0,
            practical_classes_count: practicalCounts[req.enrollment_id] || 0,
        }
      }));

      setAllRequests(records);
      setTotalCount(finalCount);
    } catch (error) {
      console.error('Error fetching exam requests:', error);
      toast.error("Erro ao carregar pedidos de exame.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = (request: RequestRecord) => {
    setSelectedRequest(request);
    setIsModalOpen(true);
  };
  
  const handleClearFilters = () => {
    setSearchTerm('');
    setDateFilter(undefined);
    setCurrentPage(0);
  };

  const handleSearchStudent = async () => {
    if (!studentSearchTerm.trim()) {
      toast.error("Digite um nome ou código de estudante para buscar.");
      return;
    }

    setIsSearching(true);
    try {
      const { data, error } = await supabase
        .from('enrollments')
        .select('*, email, total_price, amount_paid, start_date')
        .or(`full_name.ilike.%${studentSearchTerm}%,student_code.ilike.%${studentSearchTerm}%`)
        .limit(10);

      if (error) throw error;

      if (data && data.length > 0) {
        setSearchResults(data as any);
      } else {
        toast.info("Nenhum aluno encontrado.");
        setSearchResults([]);
      }
    } catch (error) {
      console.error('Erro ao buscar aluno:', error);
      toast.error("Erro ao buscar aluno.");
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectStudent = (enrollment: EnrollmentData & { email: string; total_price: number; amount_paid: number; start_date: string | null }) => {
    setSelectedEnrollment(enrollment);
    setIsCreateExamModalOpen(true);
    setSearchResults([]);
    setStudentSearchTerm('');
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
      {/* Seção para criar exame diretamente */}
      <div className="border rounded-lg p-4 bg-muted/50">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-lg font-semibold">Marcar Exame Diretamente</h3>
            <p className="text-sm text-muted-foreground">Marque um exame para um aluno sem precisar de pedido</p>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Input
            id="student-search-input"
            type="text"
            placeholder="Buscar por nome ou código do aluno..."
            value={studentSearchTerm}
            onChange={(e) => setStudentSearchTerm(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearchStudent()}
            className="flex-1"
          />
          <Button onClick={handleSearchStudent} disabled={isSearching}>
            {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Buscar'}
          </Button>
          <Button 
            onClick={() => {
              setStudentSearchTerm('');
              setSearchResults([]);
              // Foca no campo de busca após limpar
              setTimeout(() => {
                const input = document.getElementById('student-search-input');
                if (input) {
                  (input as HTMLInputElement).focus();
                }
              }, 100);
            }}
            variant="outline"
            size="sm"
          >
            <Plus className="h-4 w-4 mr-2" />
            Limpar
          </Button>
        </div>

        {searchResults.length > 0 && (
          <div className="mt-4 border rounded-lg max-h-60 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Código</TableHead>
                  <TableHead>Categoria</TableHead>
                  <TableHead className="text-right">Ação</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {searchResults.map((enrollment) => (
                  <TableRow key={enrollment.id}>
                    <TableCell>{enrollment.full_name}</TableCell>
                    <TableCell className="font-mono text-sm">{enrollment.student_code}</TableCell>
                    <TableCell>{enrollment.category}</TableCell>
                    <TableCell className="text-right">
                      <Button 
                        size="sm" 
                        onClick={() => handleSelectStudent(enrollment)}
                      >
                        Selecionar
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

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
            {allRequests.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  Nenhum pedido de exame encontrado.
                </TableCell>
              </TableRow>
            ) : (
              allRequests.map((req) => (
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
      
      {/* Paginação */}
      <div className="flex items-center justify-between mt-4">
        <p className="text-sm text-muted-foreground">
            {isFiltering ? `Mostrando ${allRequests.length} de ${totalCount} resultados filtrados.` : `Página ${currentPage + 1} de ${totalPages} (${totalCount} total)`}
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
      
      {selectedRequest && (
        <ExamRequestModal
          request={selectedRequest}
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          onUpdate={() => fetchRequests(currentPage, searchTerm, dateFilter)} // Refetch na página atual
        />
      )}

      {selectedEnrollment && (
        <CreateExamModal
          enrollment={selectedEnrollment}
          isOpen={isCreateExamModalOpen}
          onClose={() => {
            setIsCreateExamModalOpen(false);
            setSelectedEnrollment(null);
          }}
          onUpdate={() => {
            fetchRequests(currentPage, searchTerm, dateFilter);
            setIsCreateExamModalOpen(false);
            setSelectedEnrollment(null);
          }}
        />
      )}
    </div>
  );
};

export default ExamRequestsTable;