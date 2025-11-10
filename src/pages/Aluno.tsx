import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { GraduationCap, Loader2 } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useStudentAuth } from '@/hooks/use-student-auth';
import { toast } from 'sonner';

const Aluno = () => {
  const [inputCode, setInputCode] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const { isAuthenticated, login, isReady } = useStudentAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && isReady) {
      navigate('/aluno/dashboard', { replace: true });
    }
  }, [isAuthenticated, isReady, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = inputCode.trim().toUpperCase();
    if (!code) return;

    setIsLoggingIn(true);

    // O novo hook 'login' chama a Edge Function e gerencia a sessão Supabase
    const success = await login(code);

    if (success) {
      // A navegação é tratada pelo useEffect após a atualização do estado de autenticação
    }
    
    setIsLoggingIn(false);
  };

  if (!isReady) {
    return (
        <div className="min-h-[70vh] flex items-center justify-center p-4">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
    );
  }
  
  // Se isReady é true e isAuthenticated é false, mostramos o formulário
  if (isAuthenticated) {
    return null; // Já está navegando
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
              disabled={isLoggingIn}
            />
            <Button type="submit" className="w-full" disabled={isLoggingIn}>
              {isLoggingIn ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : 'Entrar'}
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