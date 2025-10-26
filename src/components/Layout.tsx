import React from 'react';
import { MadeWithDyad } from '@/components/made-with-dyad';
import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/use-auth';

interface LayoutProps {
  children: React.ReactNode;
  title: string;
  navItems: { path: string; label: string }[];
}

const Layout: React.FC<LayoutProps> = ({ children, title, navItems }) => {
  const location = useLocation();
  const { user } = useAuth();

  const handleLogout = async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      toast.success('Sessão encerrada com sucesso.');
    } catch (error) {
      console.error('Erro ao sair:', error);
      toast.error('Falha ao encerrar a sessão.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-gray-900">
      <header className="sticky top-0 z-40 w-full border-b bg-white/90 backdrop-blur-sm dark:bg-gray-950/90">
        <div className="container flex h-16 items-center justify-between px-4 md:px-6">
          <Link to="/" className="text-xl font-bold text-primary">{title}</Link>
          
          <nav className="hidden md:flex items-center space-x-4">
            {navItems.map(item => (
              <Link 
                key={item.path} 
                to={item.path} 
                className={`text-sm font-medium transition-colors hover:text-primary ${
                  location.pathname.startsWith(item.path) ? 'text-primary border-b-2 border-primary pb-1' : 'text-muted-foreground'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <Button variant="ghost" onClick={handleLogout} className="flex items-center">
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </header>

      <main className="flex-grow container mx-auto py-8 px-4 md:px-6">
        {children}
      </main>

      <footer className="border-t mt-8">
        <MadeWithDyad />
      </footer>
    </div>
  );
};

export default Layout;