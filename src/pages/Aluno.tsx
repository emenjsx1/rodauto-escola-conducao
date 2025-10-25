import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { GraduationCap, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useStudentAuth } from '@/hooks/use-student-auth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const Aluno = () => {
  const [inputCode, setInputCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { isAuthenticated, login } = useStudentAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/aluno/dashboard', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = inputCode.trim().toUpperCase();
    if (!code) return;

    setIsLoading(true);

    try {
      // 1. Verificar se o código de estudante existe e se o pagamento foi aprovado
      const { data, error } = await supabase
        .from('enrollments')
        .select('student_code, payment_status')
        .eq('student_code', code)
        .single();

      if (error && error.code === 'PGRST116') {
        toast.error("Código de estudante não encontrado.");
        return;
      }
      
      if (error) throw error;

      if (data.payment_status !== 'approved') {
        toast.warning("Seu pagamento ainda está pendente ou foi rejeitado. Consulte a página de resultados.");
        navigate('/resultados');
        return;
      }

      // 2. Login bem-sucedido
      login(data.student_code);
      toast.success("Bem-vindo ao Portal do Aluno!");
      navigate('/aluno/dashboard', { replace: true });

    } catch (err) {
      console.error('Erro de login do aluno:', err);
      toast.error("Erro ao tentar entrar. Verifique o código.");
    } finally {
      setIsLoading(false);
    }
  };

  if (isAuthenticated) {
    return null; // Wait for redirect
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <GraduationCap className="mx-auto h-10 w-10 text-primary mb-2" />
          <CardTitle className="text-2xl">Portal do Aluno</CardTitle>
          <p className="text-sm text-muted-foreground">Entre com o seu código de estudante</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input 
              placeholder="RDA-2025-XXXX" 
              aria-label="Código de Estudante"
              required
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value)}
              disabled={isLoading}
            />
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : 'Entrar'}
            </Button>
          </form>
          <div className="mt-6 space-y-2 text-center">
            <Link to="/inscricao">
                <Button variant="outline" className="w-full">Fazer Inscrição</Button>
            </Link>
            <Link to="/resultados">
                <Button variant="ghost" className="w-full">Consultar Resultados Públicos</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Aluno;