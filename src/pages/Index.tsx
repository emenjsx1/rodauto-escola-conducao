import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Users, BookOpen, Shield, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils"; // Importar cn para classes customizadas

const Index = () => {
  return (
    <div className="w-full">
      {/* 1. Hero Section */}
      <section 
        className={cn(
          "relative h-[60vh] flex items-center justify-center text-center p-4 md:p-8",
          "bg-gradient-to-br from-primary to-primary-light" // Gradiente Vermelho Rodauto
        )}
      >
        {/* Imagem de Background Sutil (Simulada com classe customizada) */}
        <div 
          className="absolute inset-0 opacity-10 bg-cover bg-center" 
          style={{ backgroundImage: "url('/placeholder.svg')" }} // Usando placeholder.svg para simular a imagem da estrada
          aria-hidden="true"
        ></div>
        
        <div className="relative z-10 max-w-4xl text-white">
          <h1 className="text-4xl md:text-6xl font-extrabold mb-4 leading-tight font-heading">
            Forma condutores responsáveis e seguros
          </h1>
          <p className="text-lg md:text-xl mb-8">
            A RODAUTO é a sua escola de condução de excelência em Moçambique.
          </p>
          <Link to="/inscricao">
            {/* Botão Primário (Vermelho) */}
            <Button size="lg" className="bg-primary text-primary-foreground text-lg px-8 py-6 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-primary-hover">
              Fazer Inscrição
            </Button>
          </Link>
        </div>
      </section>

      {/* 2. Features Section */}
      <section className="container mx-auto py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <FeatureCard icon={Users} title="Instrutores Certificados" description="Equipe altamente qualificada e experiente." />
          <FeatureCard icon={BookOpen} title="Aulas Completas" description="Teóricas e práticas para todas as categorias." />
          <FeatureCard icon={Shield} title="Licença Oficial DTM" description="Garantia de ensino reconhecido e legalizado." />
          <FeatureCard icon={CheckCircle} title="Alta Taxa de Aprovação" description="Preparamos você para o sucesso no exame." />
        </div>
      </section>

      {/* 5. CTA Section */}
      <section className="bg-primary text-primary-foreground py-16 text-center">
        <div className="container mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold mb-6 font-heading">Pronto para começar a sua jornada?</h2>
          <Link to="/inscricao">
            {/* Botão Secundário (Branco com texto primário) */}
            <Button size="lg" variant="secondary" className="text-lg px-8 py-6 bg-white text-primary hover:bg-gray-100">
              Fazer Inscrição Agora
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
};

const FeatureCard: React.FC<{ icon: React.ElementType, title: string, description: string }> = ({ icon: Icon, title, description }) => (
  <Card className="text-center p-6 shadow-light hover:shadow-medium transition-shadow duration-300">
    <CardHeader className="flex flex-col items-center p-0 mb-4">
      <div className="p-3 rounded-full bg-primary/10 text-primary mb-3">
        <Icon size={32} />
      </div>
      <CardTitle className="text-xl font-semibold font-heading">{title}</CardTitle>
    </CardHeader>
    <CardContent className="p-0">
      <p className="text-sm text-muted-foreground">{description}</p>
    </CardContent>
  </Card>
);

export default Index;