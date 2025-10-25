import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { isAdminAuthenticated, logoutAdmin } from '@/lib/admin-auth';
import { Button } from '@/components/ui/button';
import { LogOut, LayoutDashboard, Menu, X, DollarSign, Users, HelpCircle, BookOpen, FileText, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
  description: string;
}

const adminNavItems = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/enrollments', label: 'Inscrições', icon: FileText },
  { href: '/admin/crm', label: 'Gestão de Alunos', icon: Users },
  { href: '/admin/financeiro', label: 'Financeiro', icon: DollarSign },
  { href: '/admin/quiz-manager', label: 'Gestor de Quiz', icon: HelpCircle },
  { href: '/admin/courses-manager', label: 'Gestor de Cursos', icon: BookOpen },
];

const AdminLayout: React.FC<AdminLayoutProps> = ({ children, title, description }) => {
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const authenticated = isAdminAuthenticated();
    console.log('AdminLayout: Checking authentication. Status:', authenticated);
    
    if (!authenticated) {
      navigate('/admin', { replace: true });
      toast.error("Acesso negado. Faça login como administrador.");
    }
    setAuthChecked(true);
  }, [navigate]);

  const handleLogout = () => {
    logoutAdmin();
    toast.info("Sessão encerrada.");
    navigate('/admin', { replace: true });
  };

  if (!authChecked) {
    // Exibir um carregador enquanto a verificação de autenticação está em andamento
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isAdminAuthenticated()) {
    // Se a verificação terminou e não está autenticado, retorna null (o redirecionamento já ocorreu)
    return null; 
  }

  const NavLink: React.FC<{ href: string; label: string; icon: React.ElementType }> = ({ href, label, icon: Icon }) => (
    <Link
      to={href}
      onClick={() => setIsSidebarOpen(false)}
      className={cn(
        "flex items-center p-3 rounded-lg transition-colors",
        location.pathname === href 
          ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold" 
          : "hover:bg-sidebar-accent/50 text-sidebar-foreground"
      )}
    >
      <Icon className="h-5 w-5 mr-3" />
      {label}
    </Link>
  );

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex">
      {/* Mobile Header/Toggle */}
      <header className="lg:hidden sticky top-0 z-30 w-full bg-primary text-primary-foreground shadow-md flex items-center justify-between h-16 px-4">
        <h1 className="text-xl font-bold">RODAUTO Admin</h1>
        <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(true)} className="text-primary-foreground hover:bg-primary/80">
          <Menu className="h-6 w-6" />
        </Button>
      </header>

      {/* Sidebar (Desktop) */}
      <aside className="hidden lg:block w-64 bg-sidebar text-sidebar-foreground shadow-lg h-screen sticky top-0 p-4 flex-shrink-0">
        <div className="flex items-center mb-6 h-16">
          <LayoutDashboard size={32} className="text-sidebar-primary mr-2" />
          <h1 className="text-xl font-bold text-sidebar-primary">RODAUTO Admin</h1>
        </div>
        
        <Separator className="bg-sidebar-border mb-6" />

        <nav className="space-y-2">
          {adminNavItems.map((item) => (
            <NavLink key={item.href} {...item} />
          ))}
        </nav>

        <div className="mt-8 pt-4 border-t border-sidebar-border absolute bottom-4 w-[calc(100%-32px)]">
            <Button 
                variant="destructive" 
                onClick={handleLogout} 
                className="w-full"
            >
                <LogOut className="mr-2 h-4 w-4" />
                Sair
            </Button>
        </div>
      </aside>

      {/* Sidebar (Mobile Overlay) */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setIsSidebarOpen(false)} />
          <div className="relative w-64 h-full bg-sidebar text-sidebar-foreground shadow-xl p-4">
            <div className="flex justify-between items-center h-16 mb-6">
              <h1 className="text-xl font-bold text-sidebar-primary">Menu Admin</h1>
              <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(false)} className="text-sidebar-foreground hover:bg-sidebar-accent">
                <X className="h-6 w-6" />
              </Button>
            </div>
            <nav className="space-y-2">
              {adminNavItems.map((item) => (
                <NavLink key={item.href} {...item} />
              ))}
            </nav>
            <div className="mt-8 pt-4 border-t border-sidebar-border absolute bottom-4 w-[calc(100%-32px)]">
                <Button 
                    variant="destructive" 
                    onClick={handleLogout} 
                    className="w-full"
                >
                    <LogOut className="mr-2 h-4 w-4" />
                    Sair
                </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto pt-4 lg:pt-0">
        {/* Desktop Content Header */}
        <div className="hidden lg:block container mx-auto py-8 px-4 md:px-8">
          <h2 className="text-3xl font-bold text-foreground">{title}</h2>
          <p className="text-muted-foreground mt-1">{description}</p>
        </div>
        
        {/* Mobile Content Header (Below the fixed mobile header) */}
        <div className="lg:hidden container mx-auto py-4 px-4">
          <h2 className="text-2xl font-bold text-foreground">{title}</h2>
          <p className="text-muted-foreground mt-1 text-sm">{description}</p>
        </div>

        {/* Main Content */}
        <main className="container mx-auto px-4 md:px-8 pb-12">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;