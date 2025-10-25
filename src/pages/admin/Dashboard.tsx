import React from 'react';
import AdminLayout from '@/components/AdminLayout';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { BarChart3, DollarSign, Users, GraduationCap, HelpCircle, BookOpen, Eye, CheckCircle, Clock, FileText } from 'lucide-react';
import { cn } from '@/lib/utils';

// Placeholder data for stats
const stats = [
  { title: "Total de Alunos", value: "125", description: "Alunos registrados", icon: Users, color: "text-primary" },
  { title: "Pagamentos Completos", value: "98", description: "Alunos com pagamento aprovado", icon: CheckCircle, color: "text-green-600" },
  { title: "Aprovados", value: "75", description: "Concluíram com sucesso", icon: GraduationCap, color: "text-blue-600" },
  { title: "Pendentes", value: "27", description: "Em processo", icon: Clock, color: "text-orange-500" },
];

const managementCards = [
  { title: "Gestão de Inscrições", description: "Aprovar pagamentos e ver comprovantes", icon: FileText, link: "/admin/enrollments" }, // New Card
  { title: "Gestão Financeira", description: "Controle de pagamentos e receitas", icon: DollarSign, link: "/admin/financeiro" },
  { title: "CRM - Gestão de Alunos", description: "Sistema completo de relacionamento", icon: Users, link: "/admin/crm" },
  { title: "Gestão de Quiz", description: "Perguntas e respostas para prática", icon: HelpCircle, link: "/admin/quiz-manager" },
  { title: "Gestão de Cursos", description: "Cursos e categorias oferecidos", icon: BookOpen, link: "/admin/courses-manager" },
];

const Dashboard = () => {
  return (
    <AdminLayout title="Painel Administrativo" description="Visão geral e acesso rápido aos sistemas de gestão.">
      <Tabs defaultValue="overview" className="w-full">
        <TabsList className="grid w-full grid-cols-7 h-auto">
          <TabsTrigger value="overview" className="flex items-center py-2"><BarChart3 className="h-4 w-4 mr-2" /> Visão Geral</TabsTrigger>
          <TabsTrigger value="finance" className="flex items-center py-2"><DollarSign className="h-4 w-4 mr-2" /> Financeiro</TabsTrigger>
          <TabsTrigger value="crm" className="flex items-center py-2"><Users className="h-4 w-4 mr-2" /> CRM</TabsTrigger>
          <TabsTrigger value="students" className="flex items-center py-2"><GraduationCap className="h-4 w-4 mr-2" /> Alunos</TabsTrigger>
          <TabsTrigger value="quiz" className="flex items-center py-2"><HelpCircle className="h-4 w-4 mr-2" /> Quiz</TabsTrigger>
          <TabsTrigger value="courses" className="flex items-center py-2"><BookOpen className="h-4 w-4 mr-2" /> Cursos</TabsTrigger>
          <TabsTrigger value="student-view" className="flex items-center py-2"><Eye className="h-4 w-4 mr-2" /> Ver como Aluno</TabsTrigger>
        </TabsList>

        {/* Tab 1: Visão Geral */}
        <TabsContent value="overview" className="mt-4 space-y-8">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <Card key={stat.title}>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                  <stat.icon className={cn("h-4 w-4 text-muted-foreground", stat.color)} />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stat.value}</div>
                  <p className="text-xs text-muted-foreground">{stat.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <h3 className="text-xl font-semibold mt-8">Acesso Rápido</h3>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {managementCards.map((card) => (
              <Card key={card.title} className="flex flex-col justify-between">
                <CardHeader>
                  <card.icon className="h-6 w-6 text-primary mb-2" />
                  <CardTitle>{card.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground mb-4">{card.description}</p>
                  <Link to={card.link}>
                    <Button className="w-full">Abrir</Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Placeholder Tabs */}
        <TabsContent value="finance" className="mt-4">
          <Card className="p-6">
            <h3 className="text-xl font-semibold">Gestão Financeira</h3>
            <p className="text-muted-foreground mt-2">Esta área será implementada em breve para controle de pagamentos e receitas.</p>
            <Link to="/admin/financeiro"><Button className="mt-4">Abrir Área Financeira</Button></Link>
          </Card>
        </TabsContent>
        <TabsContent value="crm" className="mt-4">
          <Card className="p-6">
            <h3 className="text-xl font-semibold">CRM - Gestão de Alunos</h3>
            <p className="text-muted-foreground mt-2">Esta área será implementada em breve para gerenciar todos os alunos.</p>
            <Link to="/admin/crm"><Button className="mt-4">Abrir Sistema CRM</Button></Link>
          </Card>
        </TabsContent>
        <TabsContent value="students" className="mt-4">
          <Card className="p-6">
            <h3 className="text-xl font-semibold">Gestão de Alunos (Detalhada)</h3>
            <p className="text-muted-foreground mt-2">Aqui será possível editar notas, status de exames e aprovar pagamentos.</p>
            <Button className="mt-4" disabled>Gerenciar Alunos</Button>
          </Card>
        </TabsContent>
        <TabsContent value="quiz" className="mt-4">
          <Card className="p-6">
            <h3 className="text-xl font-semibold">Gestão de Quiz</h3>
            <p className="text-muted-foreground mt-2">Gerencie as perguntas e respostas do quiz de prática.</p>
            <Link to="/admin/quiz-manager"><Button className="mt-4">Gerenciar Quiz</Button></Link>
          </Card>
        </TabsContent>
        <TabsContent value="courses" className="mt-4">
          <Card className="p-6">
            <h3 className="text-xl font-semibold">Gestão de Cursos</h3>
            <p className="text-muted-foreground mt-2">Gerencie os cursos e categorias oferecidos pela Rodauto.</p>
            <Link to="/admin/courses-manager"><Button className="mt-4">Gerenciar Cursos</Button></Link>
          </Card>
        </TabsContent>
        <TabsContent value="student-view" className="mt-4">
          <Card className="p-6">
            <h3 className="text-xl font-semibold">Visualizar como Aluno</h3>
            <p className="text-muted-foreground mt-2">Acesse a área do aluno para testar a experiência do usuário.</p>
            <Link to="/aluno"><Button className="mt-4">Acessar Área do Aluno</Button></Link>
          </Card>
        </TabsContent>
      </Tabs>
    </AdminLayout>
  );
};

export default Dashboard;