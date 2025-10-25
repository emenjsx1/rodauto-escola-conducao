import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save } from 'lucide-react';
import { Course } from '@/hooks/use-courses';
import { Switch } from '@/components/ui/switch';

// Definindo o esquema de validação
const CourseSchema = z.object({
  category: z.string().min(1, 'A categoria (ex: B) é obrigatória.'),
  label: z.string().min(5, 'O rótulo (ex: Categoria B - Ligeiros) é obrigatório.'),
  description: z.string().min(10, 'A descrição é obrigatória.'),
  price: z.coerce.number().min(100, 'O preço deve ser um valor positivo.'),
  duration_months: z.coerce.number().min(1, 'A duração deve ser de pelo menos 1 mês.'),
  is_active: z.boolean(),
});

export type CourseFormData = z.infer<typeof CourseSchema>;

interface CourseFormProps {
  initialData?: Course;
  onSubmit: (data: CourseFormData) => Promise<void>;
  isSubmitting: boolean;
}

const CourseForm: React.FC<CourseFormProps> = ({ initialData, onSubmit, isSubmitting }) => {
  const { register, handleSubmit, formState: { errors }, setValue, watch } = useForm<CourseFormData>({
    resolver: zodResolver(CourseSchema),
    defaultValues: {
      category: initialData?.category || '',
      label: initialData?.label || '',
      description: initialData?.description || '',
      price: initialData?.price || 0,
      duration_months: initialData?.duration_months || 2,
      is_active: initialData?.is_active ?? true,
    },
  });

  const watchedIsActive = watch('is_active');

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="category">Categoria (Ex: B)</Label>
          <Input id="category" {...register('category')} disabled={!!initialData} />
          {errors.category && <p className="text-sm text-destructive">{errors.category.message}</p>}
        </div>
        <div className="space-y-2 md:col-span-2">
          <Label htmlFor="label">Rótulo (Ex: Categoria B - Ligeiros)</Label>
          <Input id="label" {...register('label')} />
          {errors.label && <p className="text-sm text-destructive">{errors.label.message}</p>}
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Descrição</Label>
        <Textarea id="description" {...register('description')} rows={3} />
        {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4 border-t">
        <div className="space-y-2">
          <Label htmlFor="price">Preço (MZN)</Label>
          <Input id="price" type="number" step="100" {...register('price')} />
          {errors.price && <p className="text-sm text-destructive">{errors.price.message}</p>}
        </div>
        <div className="space-y-2">
          <Label htmlFor="duration_months">Duração (Meses)</Label>
          <Input id="duration_months" type="number" {...register('duration_months')} />
          {errors.duration_months && <p className="text-sm text-destructive">{errors.duration_months.message}</p>}
        </div>
        <div className="flex items-center space-x-2 pt-6">
          <Switch
            id="is_active"
            checked={watchedIsActive}
            onCheckedChange={(checked) => setValue('is_active', checked)}
          />
          <Label htmlFor="is_active">Curso Ativo</Label>
        </div>
      </div>

      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
        {initialData ? 'Salvar Alterações' : 'Adicionar Curso'}
      </Button>
    </form>
  );
};

export default CourseForm;