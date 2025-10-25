import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { isAdminAuthenticated, logoutAdmin } from '@/lib/admin-auth';
import { Button } from '@/components/ui/button';
import { LogOut, LayoutDashboard } from 'lucide-react';
import { toast } from 'sonner';

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
  description: string;
}

const AdminLayout: React.FC<AdminLayoutProps> = ({ children, title, description }) => {
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAdminAuthenticated()) {
      navigate('/admin', { replace: true });
      toast.error("Acesso negado. Faça login como administrador.");
    }
  }, [navigate]);

  const handleLogout = () => {
    logoutAdmin();
    toast.info("Sessão encerrada.");
    navigate('/admin', { replace: true });
  };

  if (!isAdminAuthenticated()) {
    return null; // Prevent rendering content before redirect
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* Admin Header */}
      <header className="bg-primary text-primary-foreground shadow-md">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 md:px-8">
          <div className="flex items-center space-x-4">
            <LayoutDashboard size={24} />
            <h1 className="text-xl font-bold">RODAUTO Admin</h1>
          </div>
          <div className="flex items-center space-x-4">
            <Button variant="secondary" onClick={handleLogout} className="text-sm">
              <LogOut className="mr-2 h-4 w-4" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      {/* Content Header */}
      <div className="container mx-auto py-8 px-4 md:px-8">
        <h2 className="text-3xl font-bold text-foreground">{title}</h2>
        <p className="text-muted-foreground mt-1">{description}</p>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 md:px-8 pb-12">
        {children}
      </main>
    </div>
  );
};

export default AdminLayout;