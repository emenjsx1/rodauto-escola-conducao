import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Lock } from 'lucide-react';

const Admin = () => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <Lock className="mx-auto h-10 w-10 text-destructive mb-2" />
          <CardTitle className="text-2xl">Rodauto Admin</CardTitle>
          <p className="text-sm text-muted-foreground">Entre com suas credenciais</p>
        </CardHeader>
        <CardContent>
          <form className="space-y-4">
            <Input 
              placeholder="Usuário (admin)" 
              aria-label="Usuário"
              required
            />
            <Input 
              type="password"
              placeholder="Senha (1234)" 
              aria-label="Senha"
              required
            />
            <Button type="submit" className="w-full">Entrar</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default Admin;