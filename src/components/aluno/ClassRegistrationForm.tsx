import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Calendar as CalendarIcon, Loader2, Save, BookOpen } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface ClassRegistrationFormProps {
  enrollmentId: string;
  onClassRegistered: () => void;
}

const MOCK_TOPICS = {
    teorica: ['Sinais de Trânsito', 'Regras de Prioridade', 'Primeiros Socorros', 'Mecânica Básica', 'Legislação'],
    pratica: ['Manobras de Estacionamento', 'Condução em Cidade', 'Condução em Estrada', 'Controle de Embraiagem', 'Revisão Geral'],
};

const ClassRegistrationForm: React.FC<ClassRegistrationFormProps> = ({ enrollmentId, onClassRegistered }) => {
  const [classType, setClassType] = useState<'teorica' | 'pratica'>('teorica');
  const [topic, setTopic] = useState('');
  const [classDate, setClassDate] = useState<Date | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const time = e.target.value; // HH:mm
    const [hours, minutes] = time.split(':').map(Number);
    
    const date = classDate || new Date();
    date.setHours(hours, minutes, 0, 0);
    
    setClassDate(date);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classDate || !topic || !classType) {
      toast.error("Preencha o tipo, tópico e data/hora da aula.");
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        enrollment_id: enrollmentId,
        class_type: classType,
        topic: topic,
        class_date: classDate.toISOString(),
        status: 'concluida', // Aluno registra como concluída
        notes: notes,
      };

      const { error } = await supabase
        .from('classes')
        .insert(payload);

      if (error) throw error;

      toast.success("Aula registrada com sucesso!");
      
      // Reset form
      setTopic('');
      setClassDate(undefined);
      setNotes('');
      
      onClassRegistered();

    } catch (error) {
      console.error('Erro ao registrar aula:', error);
      toast.error("Erro ao registrar aula. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const dateValue = classDate;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 p-6 border rounded-lg bg-card shadow-sm">
      <h3 className="text-xl font-semibold flex items-center text-primary">
        <BookOpen className="h-5 w-5 mr-2" /> Registrar Nova Aula Concluída
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Tipo de Aula */}
        <div className="space-y-2">
          <Label htmlFor="class_type">Tipo de Aula</Label>
          <Select
            value={classType}
            onValueChange={(value) => {
                setClassType(value as 'teorica' | 'pratica');
                setTopic(''); // Reset topic when type changes
            }}
            disabled={isSubmitting}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione o Tipo" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="teorica">Teórica</SelectItem>
              <SelectItem value="pratica">Prática</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        {/* Tópico */}
        <div className="space-y-2">
          <Label htmlFor="topic">Tópico</Label>
          <Select
            value={topic}
            onValueChange={setTopic}
            disabled={isSubmitting}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione o Tópico" />
            </SelectTrigger>
            <SelectContent>
              {MOCK_TOPICS[classType].map(t => (
                <SelectItem key={t} value={t}>{t}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Data da Aula */}
        <div className="space-y-2">
          <Label>Data da Aula</Label>
          <Popover>
            <PopoverTrigger asChild disabled={isSubmitting}>
              <Button
                variant={"outline"}
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !dateValue && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dateValue ? format(dateValue, "PPP", { locale: ptBR }) : "Selecione a data"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={dateValue}
                onSelect={setClassDate}
                initialFocus
                locale={ptBR}
              />
            </PopoverContent>
          </Popover>
        </div>
        
        {/* Hora da Aula */}
        <div className="space-y-2">
          <Label htmlFor="time">Hora da Aula</Label>
          <Input 
            id="time" 
            type="time" 
            defaultValue={dateValue ? format(dateValue, 'HH:mm') : '10:00'}
            onChange={handleTimeChange}
            disabled={isSubmitting}
          />
        </div>
      </div>

      {/* Observações */}
      <div className="space-y-2">
        <Label htmlFor="notes">Observações (Opcional)</Label>
        <Textarea 
            id="notes" 
            placeholder="Notas sobre a aula..." 
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            disabled={isSubmitting}
        />
      </div>

      <Button type="submit" className="w-full" disabled={isSubmitting || !classDate || !topic}>
        {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
        Registrar Aula
      </Button>
    </form>
  );
};

export default ClassRegistrationForm;