import React, { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Upload, FileText, CheckCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { InscricaoFormData } from './InscricaoForm';
import { supabase } from '@/integrations/supabase/client';

// Schema de validação para o Step 2 (Documentos)
export const Step2DocumentosSchema = z.object({
  idDocumentFront: z.any().refine((file) => file instanceof File, 'A frente do BI é obrigatória.'),
  idDocumentBack: z.any().refine((file) => file instanceof File, 'O verso do BI é obrigatório.'),
});

interface StudentData {
  id: string; // Supabase enrollment ID
  code: string;
}

interface Step2DocumentosProps {
  studentData: StudentData;
  onBack: () => void;
  onComplete: () => void;
}

const Step2Documentos: React.FC<Step2DocumentosProps> = ({ studentData, onBack, onComplete }) => {
  const { register, formState: { errors }, watch, setValue, trigger } = useFormContext<InscricaoFormData>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const watchedIdDocumentFront = watch('idDocumentFront');
  const watchedIdDocumentBack = watch('idDocumentBack');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: 'idDocumentFront' | 'idDocumentBack') => {
    const file = e.target.files?.[0];
    setValue(field, file, { shouldValidate: true });
  };

  const handleSubmission = async () => {
    setIsSubmitting(true);
    
    // Validação específica do Step 2
    const isValid = await trigger(['idDocumentFront', 'idDocumentBack']);

    if (!isValid) {
      setIsSubmitting(false);
      toast.error("Por favor, faça o upload da frente e do verso do seu documento de identificação.");
      return;
    }

    const frontFile = watchedIdDocumentFront as File;
    const backFile = watchedIdDocumentBack as File;

    const frontPath = `${studentData.code}/id_document_front_${studentData.id}_${Date.now()}.${frontFile.name.split('.').pop()}`;
    const backPath = `${studentData.code}/id_document_back_${studentData.id}_${Date.now()}.${backFile.name.split('.').pop()}`;

    try {
      // 1. Upload da Frente do Documento
      const { error: frontUploadError } = await supabase.storage
        .from('receipts') // Usando o bucket 'receipts' para documentos
        .upload(frontPath, frontFile, {
          cacheControl: '3600',
          upsert: false,
        });

      if (frontUploadError) throw frontUploadError;

      // 2. Upload do Verso do Documento
      const { error: backUploadError } = await supabase.storage
        .from('receipts')
        .upload(backPath, backFile, {
          cacheControl: '3600',
          upsert: false,
        });

      if (backUploadError) throw backUploadError;
      
      // 3. Atualizar o registro da inscrição no banco de dados com os URLs dos documentos
      const { error: updateError } = await supabase
        .from('enrollments')
        .update({
          id_document_url: frontPath, // Usando o campo existente para a frente
          id_document_back_url: backPath, // Novo campo necessário para o verso
        })
        .eq('id', studentData.id);

      if (updateError) throw updateError;

      toast.success("Documentos de identificação enviados com sucesso!");
      onComplete();

    } catch (error) {
      console.error('Erro ao processar o upload dos documentos:', error);
      toast.error("Erro ao enviar documentos. Tente novamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8">
      <h2 className="text-2xl font-semibold border-b pb-2">2. Documento de Identificação (BI/Passaporte)</h2>

      <Card className="p-6 border-primary/50 bg-muted/10">
        <p className="text-lg font-medium mb-4 flex items-center">
            <FileText className="h-5 w-5 mr-2 text-primary" />
            Upload Obrigatório
        </p>
        <p className="text-sm text-muted-foreground mb-6">
            Por favor, envie uma cópia clara da frente e do verso do seu Bilhete de Identidade ou Passaporte.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Frente do Documento */}
            <div className="space-y-2">
              <Label htmlFor="idDocumentFront" className="flex items-center font-semibold">
                Frente do Documento
              </Label>
              <Input 
                id="idDocumentFront" 
                type="file" 
                accept=".jpg, .jpeg, .png, .pdf"
                onChange={(e) => handleFileChange(e, 'idDocumentFront')}
                className="cursor-pointer"
              />
              {watchedIdDocumentFront instanceof File && (
                <p className="text-sm text-green-600 flex items-center">
                  <CheckCircle size={16} className="mr-1" /> Arquivo selecionado: {watchedIdDocumentFront.name}
                </p>
              )}
              {errors.idDocumentFront && <p className="text-sm text-destructive">{errors.idDocumentFront.message as string}</p>}
            </div>

            {/* Verso do Documento */}
            <div className="space-y-2">
              <Label htmlFor="idDocumentBack" className="flex items-center font-semibold">
                Verso do Documento
              </Label>
              <Input 
                id="idDocumentBack" 
                type="file" 
                accept=".jpg, .jpeg, .png, .pdf"
                onChange={(e) => handleFileChange(e, 'idDocumentBack')}
                className="cursor-pointer"
              />
              {watchedIdDocumentBack instanceof File && (
                <p className="text-sm text-green-600 flex items-center">
                  <CheckCircle size={16} className="mr-1" /> Arquivo selecionado: {watchedIdDocumentBack.name}
                </p>
              )}
              {errors.idDocumentBack && <p className="text-sm text-destructive">{errors.idDocumentBack.message as string}</p>}
            </div>
        </div>
      </Card>

      <div className="flex justify-between pt-6">
        <Button type="button" variant="outline" onClick={onBack} disabled={isSubmitting}>
          Voltar
        </Button>
        <Button type="button" onClick={handleSubmission} disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : 'Enviar Documentos e Continuar'}
          <Upload size={18} className="ml-2" />
        </Button>
      </div>
    </div>
  );
};

export default Step2Documentos;