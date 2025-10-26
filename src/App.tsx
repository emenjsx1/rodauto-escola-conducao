import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { AuthProvider } from "./hooks/use-auth";
import Login from "./pages/Login";
import AdminDashboard from "./pages/admin/Dashboard";
import AlunoDashboard from "./pages/aluno/Dashboard";
import AlunoAulas from "./pages/aluno/Aulas";
import AlunoExames from "./pages/aluno/Exames";
import AlunoDocumentos from "./pages/aluno/Documentos";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            
            {/* Rotas do Aluno */}
            <Route path="/aluno/dashboard" element={<AlunoDashboard />} />
            <Route path="/aluno/aulas" element={<AlunoAulas />} />
            <Route path="/aluno/exames" element={<AlunoExames />} />
            <Route path="/aluno/documentos" element={<AlunoDocumentos />} />

            {/* Rotas do Admin (Placeholder) */}
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            {/* Adicione outras rotas de admin aqui (enrollments, crm, requests) */}

            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;