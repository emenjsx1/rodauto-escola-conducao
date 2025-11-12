import React from 'react';
import { useFormContext } from 'react-hook-form';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Loader2, Info } from 'lucide-react';
import { Course } from '@/hooks/use-courses';
import { mozambiqueCities } from '@/lib/navigation'; // Importando a lista de cidades

// Definindo o enum de cidades para validação
const CityEnum = z.enum(mozambiqueCities as [string, ...string[]], {
    required_error: 'Selecione a cidade.',
});

// Schema de validação (adaptado)
export const Step1Schema = z.object({
  nome: z.string().min(3, 'Nome completo é obrigatório.'),
  telefone: z.string().min(8, 'Telefone é obrigatório e deve ter pelo menos 8 dígitos.'),
  email: z.string().email('Email inválido.'),
  cidade: CityEnum, // Usando o enum de cidades
  categoria: z.enum(['A', 'B', 'C', 'D', 'E'], { required_error: 'Selecione uma categoria.' }),
  horario: z.enum(['manha', 'tarde', 'noite'], { required_error: 'Selecione um horário.' }),
});

interface Step1DadosPessoaisProps {
  onNext: () => void;
  isSubmitting: boolean;
  courses: Course[]; // Receber a lista de cursos
}

const Step1DadosPessoais: React.FC<Step1DadosPessoaisProps> = ({ onNext, isSubmitting, courses }) => {
  const { register, formState: { errors }, trigger, setValue, getValues } = useFormContext<z.infer<typeof Step1Schema>>();

  const activeCourses = courses.filter(c => c.is_active);
  const hasActiveCourses = activeCourses.length > 0;

  const handleNext = async () => {
    const isValid = await trigger([
      'nome', 'telefone', 'email', 'cidade', 'categoria', 'horario'
    ]);
    if (isValid) {
      onNext();
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-semibold border-b pb-2">1. Dados Pessoais e do Curso</h2>
      
      {/* Dados Pessoais */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="nome">Nome Completo</Label>
          <Input id="nome" placeholder="Seu nome completo" {...register('nome')} />
          {errors.nome && <p className="text-sm text-destructive">{errors.nome.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="telefone">Telefone/WhatsApp</Label>
          <Input id="telefone" placeholder="Seu número de telefone" {...register('telefone')} />
          {errors.telefone && <p className="text-sm text-destructive">{errors.telefone.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" type="email" placeholder="seu.email@exemplo.com" {...register('email')} />
          {errors.email && <p className="text-sm text-destructive">{errors.email.message}</p>}
        </div>
        
        {/* Campo Cidade (Agora Select) */}
        <div className="space-y-2">
          <Label htmlFor="cidade">Cidade</Label>
          <Select
            onValueChange={(value) => setValue('cidade', value as z.infer<typeof CityEnum>, { shouldValidate: true })}
            defaultValue={getValues('cidade')}
            disabled={isSubmitting}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione a Cidade" />
            </SelectTrigger>
            <SelectContent>
              {mozambiqueCities.map(city => (
                <SelectItem key={city} value={city}>{city}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.cidade && <p className="text-sm text-destructive">{errors.cidade.message}</p>}
        </div>
      </div>

      {/* Dados do Curso */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t">
        <div className="space-y-2">
          <Label htmlFor="categoria">Categoria</Label>
          {hasActiveCourses ? (
            <Select
              onValueChange={(value) => setValue('categoria', value as 'A' | 'B' | 'C' | 'D' | 'E', { shouldValidate: true })}
              defaultValue={getValues('categoria')}
              disabled={isSubmitting}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione a Categoria" />
              </SelectTrigger>
              <SelectContent>
                {activeCourses.map(c => (
                  <SelectItem key={c.category} value={c.category}>{c.label} ({c.price.toLocaleString('pt-MZ')} MZN)</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="p-3 bg-destructive/10 border border-destructive/50 rounded-md text-sm flex items-center">
                <Info className="h-4 w-4 mr-2 text-destructive flex-shrink-0" />
                Nenhum curso ativo disponível. Por favor, contacte a Rodauto.
            </div>
          )}
          {errors.categoria && <p className className="text-sm text-destructive">{errors.categoria.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="horario">Horário Preferido</Label>
          <Select
            onValueChange={(value) => setValue('horario', value as 'manha' | 'tarde' | 'noite', { shouldValidate: true })}
            defaultValue={getValues('horario')}
            disabled={isSubmitting}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione o Horário" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="manha">Manhã (08:00 - 12:00)</SelectItem>
              <SelectItem value="tarde">Tarde (14:00 - 18:00)</SelectItem>
              <SelectItem value="noite">Noite (18:00 - 21:00)</SelectItem>
            </SelectContent>
          </Select>
          {errors.horario && <p className="text-sm text-destructive">{errors.horario.message}</p>}
        </div>
      </div>

      <div className="flex justify-end pt-6">
        <Button type="button" onClick={handleNext} disabled={isSubmitting || !hasActiveCourses}>
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            'Próximo Passo'
          )}
        </Button>
      </div>
    </div>
  );
};

export default Step1DadosPessoais;