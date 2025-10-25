import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Layout from "./components/Layout";
import Sobre from "./pages/Sobre";
import Cursos from "./pages/Cursos";
import Inscricao from "./pages/Inscricao";
import Resultados from "./pages/Resultados";
import Contactos from "./pages/Contactos";
import Aluno from "./pages/Aluno";
import Admin from "./pages/Admin";
import AdminDashboard from "./pages/admin/Dashboard";
import Financeiro from "./pages/admin/Financeiro";
import Crm from "./pages/admin/Crm";
import QuizManager from "./pages/admin/QuizManager";
import CoursesManager from "./pages/admin/CoursesManager";
import Enrollments from "./pages/admin/Enrollments"; // New Import

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/sobre" element={<Sobre />} />
            <Route path="/cursos" element={<Cursos />} />
            <Route path="/inscricao" element={<Inscricao />} />
            <Route path="/resultados" element={<Resultados />} />
            <Route path="/contactos" element={<Contactos />} />
            <Route path="/aluno" element={<Aluno />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/financeiro" element={<Financeiro />} />
            <Route path="/admin/crm" element={<Crm />} />
            <Route path="/admin/quiz-manager" element={<QuizManager />} />
            <Route path="/admin/courses-manager" element={<CoursesManager />} />
            <Route path="/admin/enrollments" element={<Enrollments />} /> {/* New Route */}
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;