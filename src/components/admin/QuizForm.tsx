import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save } from 'lucide-react';
import { QuizQuestion } from '@/hooks/use-quiz-questions';
import { courseCategories } from '@/lib/navigation';

// Definindo o esquema de validação
const QuizSchema = z.object({
  question_text: z.string().min(10, 'A pergunta deve ter pelo menos 10 caracteres.'),
  category: z.enum(['A', 'B', 'C', 'D', 'E'], { required_error: 'Selecione uma categoria.' }),
  image_url: z.string().url('URL de imagem inválida.').optional().or(z.literal('')),
  option_a: z.string().min(1, 'Opção A é obrigatória.'),
  option_b: z.string().min(1, 'Opção B é obrigatória.'),
  option_c: z.string().min(1, 'Opção C é obrigatória.'),
  correct_option: z.enum(['A', 'B', 'C'], { required_error: 'Selecione a opção correta.' }),
});

export type QuizFormData = z.infer<typeof QuizSchema>;

interface QuizFormProps {
  initialData?: QuizQuestion;
  onSubmit: (data: QuizFormData) => Promise<void>;
  isSubmitting: boolean;
}

const QuizForm: React.FC<QuizFormProps> = ({ initialData, onSubmit, isSubmitting }) => {
  const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm<QuizFormData>({
    resolver: zodResolver(QuizSchema),
    defaultValues: {
      question_text: initialData?.question_text || '',
      category: initialData?.category as 'A' | 'B' | 'C' | 'D' | 'E' || 'B',
      image_url: initialData?.image_url || '',
      option_a: initialData?.option_a || '',
      option_b: initialData?.option_b || '',
      option_c: initialData?.option_c || '',
      correct_option: initialData?.correct_option || 'A',
    },
  });

  const watchedCategory = watch('category');
  const watchedCorrectOption = watch('correct_option');

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Pergunta e Imagem */}
      <div className="space-y-2">
        <Label htmlFor="question_text">Texto da Pergunta</Label>
        <Textarea id="question_text" placeholder="Qual é o significado deste sinal?" {...register('question_text')} rows={3} />
        {errors.question_text && <p className="text-sm text-destructive">{errors.question_text.message}</p>}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="category">Categoria</Label>
          <Select
            value={watchedCategory}
            onValueChange={(value) => setValue('category', value as 'A' | 'B' | 'C' | 'D' | 'E', { shouldValidate: true })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Selecione a Categoria" />
            </SelectTrigger>
            <SelectContent>
              {courseCategories.map(c => (
                <SelectItem key={c.category} value={c.category}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="image_url">URL da Imagem (Opcional)</Label>
          <Input id="image_url" placeholder="https://exemplo.com/sinal.png" {...register('image_url')} />
          {errors.image_url && <p className="text-sm text-destructive">{errors.image_url.message}</p>}
        </div>
      </div>

      {/* Opções de Resposta */}
      <h3 className="text-lg font-semibold pt-4 border-t">Opções de Resposta</h3>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="option_a">Opção A</Label>
          <Input id="option_a" {...register('option_a')} />
          {errors.option_a && <p className="text-sm text-destructive">{errors.option_a.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="option_b">Opção B</Label>
          <Input id="option_b" {...register('option_b')} />
          {errors.option_b && <p className="text-sm text-destructive">{errors.option_b.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="option_c">Opção C</Label>
          <Input id="option_c" {...register('option_c')} />
          {errors.option_c && <p className="text-sm text-destructive">{errors.option_c.message}</p>}
        </div>
      </div>

      {/* Opção Correta */}
      <div className="space-y-2 pt-4 border-t">
        <Label htmlFor="correct_option">Opção Correta</Label>
        <Select
          value={watchedCorrectOption}
          onValueChange={(value) => setValue('correct_option', value as 'A' | 'B' | 'C', { shouldValidate: true })}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Correta" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="A">Opção A</SelectItem>
            <SelectItem value="B">Opção B</SelectItem>
            <SelectItem value="C">Opção C</SelectItem>
          </SelectContent>
        </Select>
        {errors.correct_option && <p className="text-sm text-destructive">{errors.correct_option.message}</p>}
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
        {initialData ? 'Salvar Alterações' : 'Adicionar Pergunta'}
      </Button>
    </form>
  );
};

export default QuizForm;