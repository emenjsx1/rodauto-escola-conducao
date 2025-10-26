import React, { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon, Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const ClassSchema = z.object({
  enrollment_id: z.string().uuid(),
  class_type: z.enum(['theoretical', 'practical']),
  topic: z.string().min(1, 'O tópico é obrigatório.'),
  class_date: z.date({ required_error: 'A data da aula é obrigatória.' }),
  status: z.enum(['agendada', 'concluida', 'cancelada']).default('agendada'),
  notes: z.string().optional(),
});

export type ClassFormData = z.infer<typeof ClassSchema>; // CORREÇÃO 4: Usando ClassSchema

interface ClassFormProps {
  initialData?: ClassFormData & { id: string };
  enrollmentId: string;
  onSuccess: () => void;
  onClose: () => void;
}

const CLASS_TYPES = [
  { value: 'theoretical', label: 'Teórica (40h)' },
  { value: 'practical', label: 'Prática (27h)' },
];

const STATUS_OPTIONS = [
  { value: 'agendada', label: 'Agendada' },
  { value: 'concluida', label: 'Concluída' },
  { value: 'cancelada', label: 'Cancelada' },
];

const ClassForm: React.FC<ClassFormProps> = ({ initialData, enrollmentId, onSuccess, onClose }) => {
  const form = useForm<ClassFormData>({
    resolver: zodResolver(ClassSchema),
    defaultValues: {
      enrollment_id: enrollmentId,
      class_type: initialData?.class_type || 'theoretical',
      topic: initialData?.topic || '',
      class_date: initialData?.class_date ? new Date(initialData.class_date) : undefined,
      status: initialData?.status || 'agendada',
      notes: initialData?.notes || '',
    },
  });

  useEffect(() => {
    if (initialData) {
      form.reset({
        ...initialData,
        class_date: new Date(initialData.class_date),
      });
    } else {
      form.reset({
        enrollment_id: enrollmentId,
        class_type: 'theoretical',
        topic: '',
        class_date: undefined,
        status: 'agendada',
        notes: '',
      });
    }
  }, [initialData, enrollmentId, form]);

  const onSubmit = async (data: ClassFormData) => {
    const payload = {
      ...data,
      class_date: data.class_date.toISOString(),
    };

    try {
      let error = null;
      if (initialData) {
        // Update
        ({ error } = await supabase
          .from('classes')
          .update(payload)
          .eq('id', initialData.id));
        toast.success('Aula atualizada com sucesso!');
      } else {
        // Insert
        ({ error } = await supabase
          .from('classes')
          .insert(payload));
        toast.success('Aula agendada com sucesso!');
      }

      if (error) throw error;

      onSuccess();
      onClose();
    } catch (e) {
      console.error('Erro ao salvar aula:', e);
      toast.error('Falha ao salvar a aula. Tente novamente.');
    }
  };

  const isSubmitting = form.formState.isSubmitting;

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        
        {/* Tipo de Aula */}
        <FormField
          control={form.control}
          name="class_type"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tipo de Aula</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o tipo de aula" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {CLASS_TYPES.map(type => (
                    <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Tópico */}
        <FormField
          control={form.control}
          name="topic"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Tópico</FormLabel>
              <FormControl>
                <Input placeholder="Ex: Manobras de estacionamento" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Data da Aula */}
        <FormField
          control={form.control}
          name="class_date"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>Data da Aula</FormLabel>
              <Popover>
                <PopoverTrigger asChild>
                  <FormControl>
                    <Button
                      variant={"outline"}
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !field.value && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {field.value ? format(field.value, "PPP", { locale: ptBR }) : <span>Selecione uma data</span>}
                    </Button>
                  </FormControl>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={field.value}
                    onSelect={field.onChange}
                    disabled={(date) => date < new Date('1900-01-01')}
                    initialFocus
                    locale={ptBR}
                  />
                </PopoverContent>
              </Popover>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Status */}
        <FormField
          control={form.control}
          name="status"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Status</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione o status" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {STATUS_OPTIONS.map(status => (
                    <SelectItem key={status.value} value={status.value}>{status.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Notas */}
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notas (Opcional)</FormLabel>
              <FormControl>
                <Textarea placeholder="Notas sobre a aula..." {...field} value={field.value || ''} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex justify-end space-x-2 pt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {initialData ? 'Atualizar Aula' : 'Agendar Aula'}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default ClassForm;