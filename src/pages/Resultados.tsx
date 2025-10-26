import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, CheckCircle, XCircle, Clock, Info, TrendingUp, FileText, ArrowRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useNavigate } from 'react-router-dom';

interface EnrollmentResult {
  id: string; // Adicionado ID para o fluxo de retorno
  student_code: string;
  full_name: string;
  category: string;
  total_price: number; // Adicionado para o fluxo de retorno
  payment_option: 'total' | 'parcelas'; // Adicionado para o fluxo de retorno
  payment_status: 'pending' | 'approved' | 'rejected' | 'review'; // Adicionado 'review'
  theoretical_exam_status: 'pending' | 'approved' | 'rejected' | null;
  final_status: 'em_curso' | 'concluido' | 'reprovado' | null;
  created_at: string;
}

const Resultados = () => {
  const [studentCode, setStudentCode] = useState('');
  const [result, setResult] = useState<EnrollmentResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = studentCode.trim().toUpperCase();
    if (!code) {
      setError("Por favor, insira um código de estudante.");
      setResult(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      // Busca a inscrição pelo student_code, incluindo status de exames e dados de pagamento
      const { data, error } = await supabase
        .from('enrollments')
        .select('id, student_code, full_name, category, total_price, payment_option, payment_status, theoretical_exam_status, final_status, created_at')
        .eq('student_code', code)
        .single();

      if (error && error.code === 'PGRST116') { // No rows found
        setError("Código de estudante não encontrado.");
        toast.error("Código não encontrado.");
        return;
      }
      
      if (error) throw error;

      setResult(data as EnrollmentResult);
      toast.success("Resultado encontrado!");

    } catch (err) {
      console.error('Erro ao consultar resultados:', err);
      setError("Ocorreu um erro ao buscar os resultados. Tente novamente.");
      toast.error("Erro na consulta.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleContinuePayment = () => {
    if (!result) return;

    // Salva os dados necessários na sessão para que o InscricaoForm possa recomeçar
    sessionStorage.setItem('rodauto_inscricao_data', JSON.stringify({
        id: result.id,
        code: result.student_code,
        name: result.full_name,
        price: result.total_price,
        category: result.category,
        paymentOption: result.payment_option,
        // Nota: O InscricaoForm precisará ser ajustado para verificar se esses dados existem e pular para o Step 2 ou 3.
    }));
    
    // Redireciona para o formulário de inscrição
    navigate('/inscricao?step=2'); 
  };

  const getStatusDisplay = (status: EnrollmentResult['payment_status']) => {
    switch (status) {
      case 'approved':
        return {
          icon: <CheckCircle className="h-10 w-10 text-success" />,
          title: "Inscrição Aprovada",
          description: "Seu pagamento foi confirmado. Você pode acessar o Portal do Aluno para acompanhar suas aulas e exames.",
          badge: <Badge variant="success">Aprovado</Badge>,
          action: null,
        };
      case 'review': // NOVO STATUS
        return {
          icon: <Clock className="h-10 w-10 text-warning" />,
          title: "Pagamento em Revisão",
          description: "Seu comprovante foi recebido e está sendo verificado pela administração. Por favor, aguarde a aprovação.",
          badge: <Badge variant="warning">Em Revisão</Badge>,
          action: null,
        };
      case 'rejected':
        return {
          icon: <XCircle className="h-10 w-10 text-destructive" />,
          title: "Pagamento Rejeitado",
          description: "Houve um problema com o comprovante. Por favor, entre em contato com a administração.",
          badge: <Badge variant="destructive">Rejeitado</Badge>,
          action: null,
        };
      case 'pending':
      default:
        return {
          icon: <Clock className="h-10 w-10 text-warning" />,
          title: "Inscrição Pendente",
          description: "Aguardando o envio do comprovante de pagamento e documentos. Clique em 'Continuar Inscrição' para finalizar.",
          badge: <Badge variant="warning">Pendente</Badge>,
          action: (
            <Button onClick={handleContinuePayment} className="w-full">
                Continuar Inscrição / Enviar Comprovante
                <ArrowRight className="h-4 w-4 ml-2" />
            </Button>
          ),
        };
    }
  };

  const getExamStatusBadge = (status: string | null) => {
    if (!status || status === 'pending' || status === 'em_curso') {
      return <Badge variant="warning">Pendente</Badge>;
    }
    if (status === 'approved' || status === 'concluido') {
      return <Badge variant="success">{status === 'concluido' ? 'Concluído' : 'Aprovado'}</Badge>;
    }
    if (status === 'rejected' || status === 'reprovado') {
      return <Badge variant="destructive">{status === 'reprovado' ? 'Reprovado' : 'Rejeitado'}</Badge>;
    }
    return <Badge variant="outline">N/A</Badge>;
  };

  return (
    <div className="container mx-auto py-12 px-4 max-w-2xl">
      <h1 className="text-4xl font-bold mb-4 text-primary text-center font-heading">Consulta Pública de Resultados</h1>
      <p className="text-lg text-muted-foreground mb-8 text-center">
        Insira o seu código de estudante para verificar o status da sua inscrição.
      </p>

      <Card className="p-6 shadow-xl">
        <CardHeader className="p-0 mb-6">
          <CardTitle className="text-2xl font-heading">Consultar Código</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <form onSubmit={handleSearch} className="flex space-x-2">
            <Input 
              placeholder="Ex: RDA-2025-0001" 
              className="flex-1 font-mono"
              value={studentCode}
              onChange={(e) => setStudentCode(e.target.value)}
              disabled={isLoading}
            />
            <Button type="submit" disabled={isLoading}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              <span className="ml-2 hidden sm:inline">Consultar</span>
            </Button>
          </form>
          
          <div className="mt-8 p-4 border rounded-md bg-muted/50 min-h-[150px] flex items-center justify-center">
            {isLoading && (
              <div className="flex flex-col items-center space-y-2">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
                <p>Buscando resultados...</p>
              </div>
            )}

            {error && !isLoading && (
              <div className="text-center text-destructive flex items-center space-x-2">
                <Info className="h-5 w-5" />
                <p>{error}</p>
              </div>
            )}

            {result && !isLoading && (() => {
                const display = getStatusDisplay(result.payment_status);
                return (
                    <div className="text-center space-y-4 w-full">
                        {display.icon}
                        <h3 className="text-2xl font-bold font-heading">{display.title}</h3>
                        <p className="text-muted-foreground">{display.description}</p>
                        
                        <div className="grid grid-cols-2 gap-4 text-sm pt-4 border-t">
                            <div className="text-left">
                                <p className="font-medium">Nome:</p>
                                <p className="text-foreground">{result.full_name}</p>
                            </div>
                            <div className="text-left">
                                <p className="font-medium">Código:</p>
                                <p className="text-primary font-mono">{result.student_code}</p>
                            </div>
                            <div className="text-left">
                                <p className="font-medium">Categoria:</p>
                                <p className="text-foreground">Cat. {result.category}</p>
                            </div>
                            <div className="text-left">
                                <p className="font-medium">Status Pagamento:</p>
                                {display.badge}
                            </div>
                        </div>

                        {/* Botão de Ação (Continuar Pagamento) */}
                        {display.action && (
                            <div className="mt-6 pt-4 border-t">
                                {display.action}
                            </div>
                        )}

                        {/* Detalhes dos Exames (Visível se o pagamento for aprovado) */}
                        {result.payment_status === 'approved' && (
                            <div className="mt-6 pt-4 border-t border-border grid grid-cols-2 gap-4 text-sm">
                                <div className="text-left">
                                    <p className="font-medium flex items-center">
                                        <TrendingUp className="h-4 w-4 mr-1 text-primary" /> Exame Teórico:
                                    </p>
                                    {getExamStatusBadge(result.theoretical_exam_status)}
                                </div>
                                <div className="text-left">
                                    <p className="font-medium flex items-center">
                                        <FileText className="h-4 w-4 mr-1 text-primary" /> Status Final:
                                    </p>
                                    {getExamStatusBadge(result.final_status)}
                                </div>
                            </div>
                        )}
                    </div>
                );
            })()}

            {!isLoading && !error && !result && (
                <p className="text-muted-foreground">
                    Os resultados serão exibidos aqui após a consulta.
                </p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Resultados;