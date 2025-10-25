import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, CheckCircle, XCircle, Clock, Info, TrendingUp, FileText } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface EnrollmentResult {
  student_code: string;
  full_name: string;
  category: string;
  payment_status: 'pending' | 'approved' | 'rejected';
  theoretical_exam_status: 'pending' | 'approved' | 'rejected' | null;
  final_status: 'em_curso' | 'concluido' | 'reprovado' | null;
  created_at: string;
}

const Resultados = () => {
  const [studentCode, setStudentCode] = useState('');
  const [result, setResult] = useState<EnrollmentResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      // Busca a inscrição pelo student_code, incluindo status de exames
      const { data, error } = await supabase
        .from('enrollments')
        .select('student_code, full_name, category, payment_status, theoretical_exam_status, final_status, created_at')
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

  const getStatusDisplay = (status: EnrollmentResult['payment_status']) => {
    switch (status) {
      case 'approved':
        return {
          icon: <CheckCircle className="h-10 w-10 text-success" />,
          title: "Inscrição Aprovada",
          description: "Seu pagamento foi confirmado. Você pode acessar o Portal do Aluno para acompanhar suas aulas e exames.",
          badge: <Badge variant="success">Aprovado</Badge>
        };
      case 'rejected':
        return {
          icon: <XCircle className="h-10 w-10 text-destructive" />,
          title: "Pagamento Rejeitado",
          description: "Houve um problema com o comprovante. Por favor, entre em contato com a administração.",
          badge: <Badge variant="destructive">Rejeitado</Badge>
        };
      case 'pending':
      default:
        return {
          icon: <Clock className="h-10 w-10 text-warning" />,
          title: "Pagamento Pendente",
          description: "Seu comprovante está em análise. Verificaremos em até 24 horas.",
          badge: <Badge variant="warning">Pendente</Badge>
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

            {result && !isLoading && (
              <div className="text-center space-y-4 w-full">
                {getStatusDisplay(result.payment_status).icon}
                <h3 className="text-2xl font-bold font-heading">{getStatusDisplay(result.payment_status).title}</h3>
                <p className="text-muted-foreground">{getStatusDisplay(result.payment_status).description}</p>
                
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
                        {getStatusDisplay(result.payment_status).badge}
                    </div>
                </div>

                {/* Detalhes dos Exames (Visível apenas se o pagamento for aprovado) */}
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
            )}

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