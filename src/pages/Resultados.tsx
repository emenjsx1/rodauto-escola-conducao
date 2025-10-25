import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, CheckCircle, XCircle, Clock, Info } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Loader2 } from 'lucide-react';

interface EnrollmentResult {
  student_code: string;
  full_name: string;
  category: string;
  payment_status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

const Resultados = () => {
  const [studentCode, setStudentCode] = useState('');
  const [result, setResult] = useState<EnrollmentResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentCode.trim()) {
      setError("Por favor, insira um código de estudante.");
      setResult(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      // Busca a inscrição pelo student_code
      // Nota: A política RLS atual só permite SELECT para usuários autenticados.
      // Para que esta consulta pública funcione, precisamos de uma política RLS específica.
      // Vou assumir que a política RLS será ajustada para permitir a busca por código.
      
      const { data, error } = await supabase
        .from('enrollments')
        .select('student_code, full_name, category, payment_status, created_at')
        .eq('student_code', studentCode.trim())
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
          icon: <CheckCircle className="h-10 w-10 text-green-500" />,
          title: "Pagamento Aprovado",
          description: "Sua inscrição está confirmada. Entraremos em contato em breve para agendar suas aulas.",
          badge: <Badge className="bg-green-500 hover:bg-green-600">Aprovado</Badge>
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
          icon: <Clock className="h-10 w-10 text-orange-500" />,
          title: "Pagamento Pendente",
          description: "Seu comprovante está em análise. Verificaremos em até 24 horas.",
          badge: <Badge variant="secondary">Pendente</Badge>
        };
    }
  };

  return (
    <div className="container mx-auto py-12 px-4 max-w-2xl">
      <h1 className="text-4xl font-bold mb-4 text-primary text-center">Consulta Pública de Resultados</h1>
      <p className="text-lg text-muted-foreground mb-8 text-center">
        Insira o seu código de estudante para verificar o status da sua inscrição.
      </p>

      <Card className="p-6 shadow-xl">
        <CardHeader className="p-0 mb-6">
          <CardTitle className="text-2xl">Consultar Código</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <form onSubmit={handleSearch} className="flex space-x-2">
            <Input 
              placeholder="Ex: RDA-2025-0001" 
              className="flex-1"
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
                <h3 className="text-2xl font-bold">{getStatusDisplay(result.payment_status).title}</h3>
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
                        <p className="font-medium">Status:</p>
                        {getStatusDisplay(result.payment_status).badge}
                    </div>
                </div>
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