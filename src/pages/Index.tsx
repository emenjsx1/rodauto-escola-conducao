import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "react-router-dom";
import { Users, BookOpen, Shield, CheckCircle, Clock, TrendingUp, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import TestimonialCard from "@/components/TestimonialCard";
import GallerySection from "@/components/GallerySection"; // Importando a nova seção

const Index = () => {
  return (
    <div className="w-full">
      {/* 1. Hero Section */}
      <section 
        className={cn(
          "relative h-[70vh] flex items-center justify-center text-center px-4 py-16 md:p-8",
          "bg-gradient-to-br from-primary to-primary-light" // Gradiente Vermelho Rodauto
        )}
      >
        {/* Imagem de Background Sutil */}
        <div 
          className="absolute inset-0 bg-cover bg-center opacity-10" 
          style={{ 
            backgroundImage: "url('/estrada-asfalto-perspectiva.jpg')",
          }}
          aria-hidden="true"
        ></div>
        
        <div className="relative z-10 max-w-4xl text-white">
          <h1 className="text-3xl md:text-5xl font-extrabold mb-4 leading-tight font-heading">
            Forma condutores responsáveis e seguros
          </h1>
          <p className="text-base md:text-xl mb-8">
            A RODAUTO é a sua escola de condução de excelência em Moçambique.
          </p>
          <Link to="/inscricao">
            {/* Botão Primário (Branco com texto primário) */}
            <Button 
              size="lg" 
              variant="secondary" // Usando secondary para base branca
              className="bg-white text-primary text-base px-6 py-5 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 hover:bg-gray-100"
            >
              Fazer Inscrição
            </Button>
          </Link>
        </div>
      </section>

      {/* 2. Features Section (Mantida) */}
      <section className="container mx-auto py-16">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <FeatureCard icon={Users} title="Instrutores Certificados" description="Equipe altamente qualificada e experiente." />
          <FeatureCard icon={BookOpen} title="Aulas Completas" description="Teóricas e práticas para todas as categorias." />
          <FeatureCard icon={Shield} title="Licença Oficial DTM" description="Garantia de ensino reconhecido e legalizado." />
          <FeatureCard icon={CheckCircle} title="Alta Taxa de Aprovação" description="Preparamos você para o sucesso no exame." />
        </div>
      </section>

      {/* 3. Porque Escolher a Rodauto */}
      <section className="bg-muted py-16">
        <div className="container mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-bold mb-12 font-heading text-primary">
            Porque escolher a Rodauto?
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <WhyChooseCard 
              icon={Shield} 
              title="Segurança em Primeiro Lugar" 
              description="Priorizamos a segurança em todas as nossas aulas, preparando condutores conscientes e responsáveis." 
            />
            <WhyChooseCard 
              icon={Clock} 
              title="Horários Flexíveis" 
              description="Oferecemos aulas de manhã, tarde e noite para se adaptar à tua rotina e disponibilidade." 
            />
            <WhyChooseCard 
              icon={TrendingUp} 
              title="Excelência Comprovada" 
              description="Anos de experiência e centenas de alunos aprovados demonstram a qualidade do nosso ensino." 
            />
          </div>
        </div>
      </section>
      
      {/* 4. Galeria de Fotos (NOVA SEÇÃO) */}
      <GallerySection />

      {/* 5. Testemunhos */}
      <section className="container mx-auto py-16">
        <h2 className="text-3xl md:text-4xl font-bold mb-12 font-heading text-center">
          O que dizem os nossos alunos
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <TestimonialCard 
            quote="Excelente escola! Passei no exame à primeira tentativa graças aos instrutores da Rodauto."
            author="João Silva"
            rating={5}
          />
          <TestimonialCard 
            quote="Profissionais muito competentes e pacientes. Recomendo a todos que querem aprender a conduzir."
            author="Maria Costa"
            rating={5}
          />
          <TestimonialCard 
            quote="Ótima experiência! Horários flexíveis e aulas práticas muito bem estruturadas."
            author="Carlos Mendes"
            rating={5}
          />
        </div>
      </section>

      {/* 6. CTA Section (Mantida) */}
      <section className="bg-primary text-primary-foreground py-16 text-center">
        <div className="container mx-auto">
          <h2 className="text-3xl md:text-4xl font-bold mb-6 font-heading">Pronto para começar?</h2>
          <p className="text-lg mb-8">Inscreve-te agora e torna-te um condutor responsável com a Rodauto!</p>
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

const WhyChooseCard: React.FC<{ icon: React.ElementType, title: string, description: string }> = ({ icon: Icon, title, description }) => (
    <Card className="text-center p-6 border-primary/20 hover:border-primary transition-colors duration-300">
        <CardHeader className="flex flex-col items-center p-0 mb-4">
            <div className="p-3 rounded-full bg-primary text-primary-foreground mb-3 shadow-md">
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