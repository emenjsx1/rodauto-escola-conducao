import React, { useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useStudentAuth } from '@/hooks/use-student-auth';
import { Button } from '@/components/ui/button';
import { LogOut, GraduationCap, Home, BookOpen, FileText, TrendingUp, HelpCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';

interface StudentLayoutProps {
  children: React.ReactNode;
  title: string;
}

const navItems = [
  { href: '/aluno/dashboard', label: 'Dashboard', icon: Home },
  // { href: '/aluno/aulas', label: 'Minhas Aulas', icon: BookOpen }, // Removido
  { href: '/aluno/quiz', label: 'Simulador de Quiz', icon: HelpCircle },
  { href: '/aluno/exames', label: 'Status dos Exames', icon: TrendingUp },
  // { href: '/aluno/documentos', label: 'Documentos', icon: FileText }, // Removido
];

const StudentLayout: React.FC<StudentLayoutProps> = ({ children, title }) => {
  const { isAuthenticated, studentCode, logout } = useStudentAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/aluno', { replace: true });
      toast.error("Acesso negado. Faça login com seu código de estudante.");
    }
  }, [isAuthenticated, navigate]);

  const handleLogout = () => {
    logout();
    toast.info("Sessão encerrada.");
    navigate('/aluno', { replace: true });
  };

  if (!isAuthenticated) {
    return null; // Prevent rendering content before redirect
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-64 bg-sidebar text-sidebar-foreground shadow-lg lg:h-screen lg:sticky lg:top-0 p-4">
        <div className="flex items-center justify-between lg:justify-start mb-6">
          <GraduationCap size={32} className="text-sidebar-primary mr-2" />
          <h1 className="text-xl font-bold text-sidebar-primary">Portal do Aluno</h1>
        </div>
        
        <Separator className="bg-sidebar-border mb-6" />

        <nav className="space-y-2">
          {navItems.map((item) => (
            <Link 
              key={item.href} 
              to={item.href}
              className={cn(
                "flex items-center p-3 rounded-lg transition-colors",
                location.pathname === item.href 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold" 
                  : "hover:bg-sidebar-accent/50"
              )}
            >
              <item.icon className="h-5 w-5 mr-3" />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="mt-8 pt-4 border-t border-sidebar-border">
            <p className="text-sm text-sidebar-foreground/70 mb-2">Código: <span className="font-mono text-sidebar-primary">{studentCode}</span></p>
            <Button 
                variant="secondary" 
                onClick={handleLogout} 
                className="w-full bg-sidebar-accent hover:bg-sidebar-accent/80 text-sidebar-accent-foreground"
            >
                <LogOut className="mr-2 h-4 w-4" />
                Sair
            </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 p-4 lg:p-8">
        <header className="mb-6">
          <h2 className="text-3xl font-bold text-foreground">{title}</h2>
        </header>
        <main>
          {children}
        </main>
      </div>
    </div>
  );
};

export default StudentLayout;