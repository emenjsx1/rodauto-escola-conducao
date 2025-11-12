import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import Layout from "./components/Layout";
import Sobre from "./pages/Sobre";
import Cursos from "./pages/Cursos";
import Inscricao from "./pages/Inscricao";
import Resultados from "./pages/Resultados";
import Contactos from "./pages/Contactos";
import Galeria from "./pages/Galeria"; // Importando a nova página
import Aluno from "./pages/Aluno";
import Admin from "./pages/Admin";
import AdminDashboard from "./pages/admin/Dashboard";
import Financeiro from "./pages/admin/Financeiro";
import Crm from "./pages/admin/Crm";
import QuizManager from "./pages/admin/QuizManager";
import CoursesManager from "./pages/admin/CoursesManager";
import Enrollments from "./pages/admin/Enrollments";
import ClassesManager from "./pages/admin/ClassesManager";
import ExamRequests from "./pages/admin/ExamRequests";
import Comunicacao from "./pages/admin/Comunicacao";
import StudentDashboard from "./pages/aluno/Dashboard";
// import StudentAulas from "./pages/aluno/Aulas"; // Removido
// import StudentDocumentos from "./pages/aluno/Documentos"; // Removido
import StudentExames from "./pages/aluno/Exames";
import StudentQuiz from "./pages/aluno/Quiz";

const queryClient = new QueryClient();

// Componente Wrapper para rotas públicas
const PublicLayoutWrapper = () => (
  <Layout>
    <Outlet />
  </Layout>
);

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      {/* Removido Toaster (sistema antigo) */}
      <Sonner />
      <BrowserRouter>
        <Routes>
          {/* Public Routes wrapped in Layout */}
          <Route element={<PublicLayoutWrapper />}>
            <Route path="/" element={<Index />} />
            <Route path="/sobre" element={<Sobre />} />
            <Route path="/cursos" element={<Cursos />} />
            <Route path="/galeria" element={<Galeria />} /> {/* Nova Rota */}
            <Route path="/inscricao" element={<Inscricao />} />
            <Route path="/resultados" element={<Resultados />} />
            <Route path="/contactos" element={<Contactos />} />
            <Route path="/aluno" element={<Aluno />} />
          </Route>

          {/* Admin Routes (No Layout) */}
          <Route path="/admin" element={<Admin />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
          <Route path="/admin/financeiro" element={<Financeiro />} />
          <Route path="/admin/crm" element={<Crm />} />
          <Route path="/admin/quiz-manager" element={<QuizManager />} />
          <Route path="/admin/courses-manager" element={<CoursesManager />} />
          <Route path="/admin/enrollments" element={<Enrollments />} />
          <Route path="/admin/classes-manager" element={<ClassesManager />} />
          <Route path="/admin/exam-requests" element={<ExamRequests />} />
          <Route path="/admin/comunicacao" element={<Comunicacao />} />

          {/* Student Portal Routes (No Layout, uses StudentLayout internally) */}
          <Route path="/aluno/dashboard" element={<StudentDashboard />} />
          {/* <Route path="/aluno/aulas" element={<StudentAulas />} /> */}
          {/* <Route path="/aluno/documentos" element={<StudentDocumentos />} /> */}
          <Route path="/aluno/exames" element={<StudentExames />} />
          <Route path="/aluno/quiz" element={<StudentQuiz />} />

          {/* CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;