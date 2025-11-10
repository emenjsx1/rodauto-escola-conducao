import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Lock, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAdminAuth } from '@/hooks/use-admin-auth';

const Admin = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const { isAuthenticated, login, isReady } = useAdminAuth();
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && isReady) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [isAuthenticated, isReady, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    
    const success = await login(email, password);
    
    if (success) {
        // O hook useAdminAuth lida com o toast de sucesso e a navegação via useEffect
    } else {
        setPassword('');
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
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <Lock className="mx-auto h-10 w-10 text-destructive mb-2" />
          <CardTitle className="text-2xl">Rodauto Admin</CardTitle>
          <p className="text-sm text-muted-foreground">Entre com suas credenciais de administrador</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input 
              type="email"
              placeholder="Email" 
              aria-label="Email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoggingIn}
            />
            <Input 
              type="password"
              placeholder="Senha" 
              aria-label="Senha"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoggingIn}
            />
            <Button type="submit" className="w-full" disabled={isLoggingIn}>
                {isLoggingIn ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : 'Entrar'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Admin;