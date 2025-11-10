import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { LogOut, LayoutDashboard, Menu, X, DollarSign, Users, HelpCircle, BookOpen, FileText, Loader2, Calendar, Send, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';
import { useAdminAuth } from '@/hooks/use-admin-auth';

interface AdminLayoutProps {
  children: React.ReactNode;
  title: string;
  description: string;
}

const adminNavItems = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/enrollments', label: 'Inscrições', icon: FileText },
  { href: '/admin/crm', label: 'Gestão de Alunos', icon: Users },
  { href: '/admin/classes-manager', label: 'Gestor de Aulas', icon: Calendar },
  { href: '/admin/exam-requests', label: 'Pedidos de Exame', icon: Send },
  { href: '/admin/financeiro', label: 'Financeiro', icon: DollarSign },
  { href: '/admin/comunicacao', label: 'Comunicação', icon: Mail },
  { href: '/admin/quiz-manager', label: 'Gestor de Quiz', icon: HelpCircle },
  { href: '/admin/courses-manager', label: 'Gestor de Cursos', icon: BookOpen },
];

const AdminLayout: React.FC<AdminLayoutProps> = ({ children, title, description }) => {
  const navigate = useNavigate();
  const { isAuthenticated, isAdmin, logout, isReady, user } = useAdminAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    if (isReady && !isAuthenticated) {
      // Se não estiver pronto ou não autenticado, redireciona para a página de login
      navigate('/admin', { replace: true });
      // O toast de erro já é disparado pelo hook se o login falhar ou se não for admin
    }
  }, [isAuthenticated, isReady, navigate]);

  const handleLogout = () => {
    logout();
    // A navegação é tratada pelo useEffect
  };

  // 1. Se não estiver pronto, mostra o loader
  if (!isReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }
  
  // 2. Se estiver pronto, mas não autenticado, o useEffect já disparou o redirecionamento.
  // Retornamos null para evitar renderizar o layout incompleto.
  if (!isAuthenticated) {
      return null;
  }

  const NavLink: React.FC<{ href: string; label: string; icon: React.ElementType }> = ({ href, label, icon: Icon }) => (
    <Link
      to={href}
      onClick={() => setIsSidebarOpen(false)}
      className={cn(
        "flex items-center p-3 rounded-lg transition-colors text-sm",
        location.pathname === href 
          ? "bg-primary text-primary-foreground font-semibold hover:bg-primary/90" 
          : "hover:bg-muted text-foreground"
      )}
    >
      <Icon className="h-5 w-5 mr-3" />
      {label}
    </Link>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col lg:flex-row">
      {/* Sidebar (Desktop) */}
      <aside className="hidden lg:block w-64 bg-card border-r shadow-sm h-screen sticky top-0 p-4 flex-shrink-0">
        <div className="flex items-center mb-6 h-16">
          <LayoutDashboard size={32} className="text-primary mr-2" />
          <h1 className="text-xl font-bold text-primary">RODAUTO Admin</h1>
        </div>
        
        <Separator className="mb-6" />

        <nav className="space-y-2">
          {adminNavItems.map((item) => (
            <NavLink key={item.href} {...item} />
          ))}
        </nav>

        <div className="mt-8 pt-4 border-t absolute bottom-4 w-[calc(100%-32px)]">
            <p className="text-xs text-muted-foreground mb-2 truncate">Logado como: {user?.email}</p>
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

      {/* Mobile Header/Toggle and Overlay (Simplified) */}
      <header className="lg:hidden sticky top-0 z-30 w-full bg-primary text-primary-foreground shadow-md flex items-center justify-between h-16 px-4">
        <h1 className="text-xl font-bold">RODAUTO Admin</h1>
        <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(true)} className="text-primary-foreground hover:bg-primary/80">
          <Menu className="h-6 w-6" />
        </Button>
      </header>

      {/* Mobile Sidebar */}
      {isSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/50" onClick={() => setIsSidebarOpen(false)} />
          <div className="relative w-64 h-full bg-card shadow-xl p-4">
            <div className="flex justify-between items-center h-16 mb-6">
              <h1 className="text-xl font-bold text-primary">Menu Admin</h1>
              <Button variant="ghost" size="icon" onClick={() => setIsSidebarOpen(false)} className="text-foreground hover:bg-muted">
                <X className="h-6 w-6" />
              </Button>
            </div>
            <nav className="space-y-2">
              {adminNavItems.map((item) => (
                <NavLink key={item.href} {...item} />
              ))}
            </nav>
            <div className="mt-8 pt-4 border-t absolute bottom-4 w-[calc(100%-32px)]">
                <p className="text-xs text-muted-foreground mb-2 truncate">Logado como: {user?.email}</p>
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
      <div className="flex-1 overflow-y-auto">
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
    </div>
  );
};

export default AdminLayout;