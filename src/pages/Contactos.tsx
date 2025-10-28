import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Phone, Mail, MapPin, Clock, Send } from 'lucide-react';
import { toast } from 'sonner';

const WHATSAPP_NUMBER = '855253617'; // Número de destino em Moçambique (85)
const WEBHOOK_URL = 'https://n8n.ejss.space/webhook/rodauto';

const Contactos = () => {
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [telefone, setTelefone] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!nome || !telefone || !mensagem) {
        toast.error("Por favor, preencha o nome, telefone e a mensagem.");
        return;
    }

    setIsSubmitting(true);

    const formData = {
        nome,
        email,
        telefone,
        mensagem,
        timestamp: new Date().toISOString(),
        source: 'Rodauto Website Contact Form',
    };

    // 1. Enviar dados para o Webhook
    try {
        await fetch(WEBHOOK_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData),
        });
        // Não verificamos o status da resposta do webhook, apenas garantimos que a requisição foi enviada.
        console.log('Dados enviados para o webhook com sucesso.');
    } catch (error) {
        console.error('Erro ao enviar dados para o webhook:', error);
        // Continuamos o processo mesmo se o webhook falhar
        toast.warning("Falha ao registrar o contato no sistema externo, mas continuaremos para o WhatsApp.");
    }

    // 2. Formatar a mensagem para WhatsApp
    const formattedMessage = `*Nova Mensagem de Contato (Site Rodauto)*\n\n` +
                             `Nome: ${nome}\n` +
                             `Telefone: ${telefone}\n` +
                             `Email: ${email || 'N/A'}\n\n` +
                             `Mensagem:\n${mensagem}`;

    // 3. Codificar a mensagem para URL
    const encodedMessage = encodeURIComponent(formattedMessage);
    
    // 4. Construir a URL do WhatsApp (usando o formato internacional +258)
    const whatsappUrl = `https://wa.me/258${WHATSAPP_NUMBER}?text=${encodedMessage}`;

    // 5. Abrir em nova aba
    window.open(whatsappUrl, '_blank');
    
    // 6. Limpar formulário e finalizar
    toast.success("Contato registrado e redirecionando para o WhatsApp...");
    setNome('');
    setEmail('');
    setTelefone('');
    setMensagem('');
    setIsSubmitting(false);
  };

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
            <CardTitle className="text-2xl">Envie-nos uma Mensagem via WhatsApp</CardTitle>
            <p className="text-sm text-muted-foreground">Preencha os campos e clique em enviar para iniciar uma conversa no WhatsApp.</p>
          </CardHeader>
          <CardContent className="p-0">
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input 
                placeholder="Nome completo" 
                required 
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                disabled={isSubmitting}
              />
              <Input 
                type="email" 
                placeholder="Email (Opcional)" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSubmitting}
              />
              <Input 
                placeholder="Telefone/WhatsApp (Obrigatório)" 
                required 
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                disabled={isSubmitting}
              />
              <Textarea 
                placeholder="Sua mensagem..." 
                rows={5} 
                required 
                value={mensagem}
                onChange={(e) => setMensagem(e.target.value)}
                disabled={isSubmitting}
              />
              <Button type="submit" className="w-full bg-whatsapp hover:bg-whatsapp-hover" disabled={isSubmitting}>
                <Send className="h-4 w-4 mr-2" /> Enviar Mensagem via WhatsApp
              </Button>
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