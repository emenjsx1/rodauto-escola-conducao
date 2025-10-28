import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Phone, Mail, MapPin, Clock } from 'lucide-react';

const Contactos = () => {
  return (
    <div className="container mx-auto py-12 px-4">
      <h1 className="text-4xl font-bold mb-4 text-primary">Entre em Contacto</h1>
      <p className="text-lg text-muted-foreground mb-10">
        Estamos disponíveis para responder a todas as suas questões.
      </p>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Informações de Contato */}
        <div className="lg:col-span-1 space-y-6">
          <InfoCard icon={Phone} title="Telefones" content="+258 84 XXX XXX / +258 82 XXX XXX" />
          <InfoCard icon={Mail} title="Email" content="info@rodauto.co.mz / inscricoes@rodauto.co.mz" />
          <InfoCard icon={MapPin} title="Endereço" content="Avenida Julius Nyerere, nº 123, Maputo" />
          <InfoCard icon={Clock} title="Horário" content="Seg-Sex: 08:00 - 18:00 | Sáb: 08:00 - 13:00" />
        </div>

        {/* Formulário de Contato */}
        <Card className="lg:col-span-2 p-6 shadow-lg">
          <CardHeader className="p-0 mb-6">
            <CardTitle className="text-2xl">Envie-nos uma Mensagem</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <form className="space-y-4">
              <Input placeholder="Nome completo" required />
              <Input type="email" placeholder="Email" required />
              <Input placeholder="Telefone" required />
              <Textarea placeholder="Sua mensagem..." rows={5} required />
              <Button type="submit" className="w-full">Enviar Mensagem</Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

const InfoCard: React.FC<{ icon: React.ElementType, title: string, content: string }> = ({ icon: Icon, title, content }) => (
    <Card className="p-4">
        <div className="flex items-start space-x-4">
            <Icon size={24} className="text-primary mt-1 flex-shrink-0" />
            <div>
                <h3 className="font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground whitespace-pre-line">{content}</p>
            </div>
        </div>
    </Card>
);

export default Contactos;