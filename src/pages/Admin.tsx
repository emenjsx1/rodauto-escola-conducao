import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { authenticateAdmin, setAdminAuthenticated, isAdminAuthenticated } from '@/lib/admin-auth';
import { toast } from 'sonner';

const Admin = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (isAdminAuthenticated()) {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [navigate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (authenticateAdmin(username, password)) {
      setAdminAuthenticated(true);
      toast.success("Login de administrador bem-sucedido!");
      navigate('/admin/dashboard', { replace: true });
    } else {
      toast.error("Credenciais inválidas. Tente novamente.");
      setPassword('');
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <Lock className="mx-auto h-10 w-10 text-destructive mb-2" />
          <CardTitle className="text-2xl">Rodauto Admin</CardTitle>
          <p className="text-sm text-muted-foreground">Entre com suas credenciais</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input 
              placeholder="Usuário (admin)" 
              aria-label="Usuário"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
            <Input 
              type="password"
              placeholder="Senha (1234)" 
              aria-label="Senha"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <Button type="submit" className="w-full">Entrar</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Admin;