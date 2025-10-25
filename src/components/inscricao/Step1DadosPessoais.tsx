import React from 'react';
import { useFormContext } from 'react-hook-form';
import { z } from 'zod';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import { Course } from '@/hooks/use-courses'; // Importar o tipo Course

// Schema de validação (adaptado da documentação)
export const Step1Schema = z.object({
  nome: z.string().min(3, 'Nome completo é obrigatório.'),
  // ALTERAÇÃO: Removendo a regex estrita para permitir qualquer formato de telefone.
  telefone: z.string().min(8, 'Telefone é obrigatório e deve ter pelo menos 8 dígitos.'),
  email: z.string().email('Email inválido.'),
  cidade: z.string().min(2, 'Cidade é obrigatória.'),
  categoria: z.enum(['A', 'B', 'C', 'D', 'E'], { required_error: 'Selecione uma categoria.' }),
  nivel: z.enum(['iniciante', 'intermedio', 'avancado'], { required_error: 'Selecione um nível.' }),
  horario: z.enum(['manha', 'tarde', 'noite'], { required_error: 'Selecione um horário.' }),
});

interface Step1DadosPessoaisProps {
  onNext: () => void;
  isSubmitting: boolean;
  courses: Course[]; // Receber a lista de cursos
}

const Step1DadosPessoais: React.FC<Step1DadosPessoaisProps> = ({ onNext, isSubmitting, courses }) => {
  const { register, formState: { errors }, trigger, setValue, getValues } = useFormContext<z.infer<typeof Step1Schema>>();

  const handleNext = async () => {
    const isValid = await trigger([
      'nome', 'telefone', 'email', 'cidade', 'categoria', 'nivel', 'horario'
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
        <div className="space-y-2">
          <Label htmlFor="cidade">Cidade</Label>
          <Input id="cidade" placeholder="Maputo, Beira, Nampula..." {...register('cidade')} />
          {errors.cidade && <p className="text-sm text-destructive">{errors.cidade.message}</p>}
        </div>
      </div>

      {/* Dados do Curso */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
        <div className="space-y-2">
          <Label htmlFor="categoria">Categoria</Label>
          <Select
            onValueChange={(value) => setValue('categoria', value as 'A' | 'B' | 'C' | 'D' | 'E', { shouldValidate: true })}
            defaultValue={getValues('categoria')}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione a Categoria" />
            </SelectTrigger>
            <SelectContent>
              {courses.filter(c => c.is_active).map(c => (
                <SelectItem key={c.category} value={c.category}>{c.label} ({c.price.toLocaleString('pt-MZ')} MZN)</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.categoria && <p className="text-sm text-destructive">{errors.categoria.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="nivel">Nível de Experiência</Label>
          <Select
            onValueChange={(value) => setValue('nivel', value as 'iniciante' | 'intermedio' | 'avancado', { shouldValidate: true })}
            defaultValue={getValues('nivel')}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione o Nível" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="iniciante">Iniciante (Nunca conduzi)</SelectItem>
              <SelectItem value="intermedio">Intermédio (Alguma prática)</SelectItem>
              <SelectItem value="avancado">Avançado (Preciso apenas de certificação)</SelectItem>
            </SelectContent>
          </Select>
          {errors.nivel && <p className="text-sm text-destructive">{errors.nivel.message}</p>}
        </div>

        <div className="space-y-2">
          <Label htmlFor="horario">Horário Preferido</Label>
          <Select
            onValueChange={(value) => setValue('horario', value as 'manha' | 'tarde' | 'noite', { shouldValidate: true })}
            defaultValue={getValues('horario')}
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
        <Button type="button" onClick={handleNext} disabled={isSubmitting}>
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