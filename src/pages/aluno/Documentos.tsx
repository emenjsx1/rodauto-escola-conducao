import React, { useState, useMemo } from 'react';
import StudentLayout from '@/components/StudentLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Download, Upload, Clock, CheckCircle, XCircle, Loader2, Info } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useStudentEnrollment } from '@/hooks/use-student-enrollment';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge'; // Importação adicionada

// Documentos mockados (mantidos para outros documentos, mas o BI será dinâmico)
const mockResources = [
    { id: 1, name: 'Contrato de Inscrição', status: 'Disponível', link: '#' },
    { id: 2, name: 'Manual do Código de Estrada', status: 'Disponível', link: '#' },
];

interface DocumentStatus {
    status: 'uploaded' | 'pending';
    url: string | null;
}

const Documentos = () => {
  const { enrollment, isLoading, refetch } = useStudentEnrollment();
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFileFront, setSelectedFileFront] = useState<File | null>(null);
  const [selectedFileBack, setSelectedFileBack] = useState<File | null>(null);

  const biStatus: { front: DocumentStatus, back: DocumentStatus } = useMemo(() => {
    return {
        front: {
            status: enrollment?.id_document_url ? 'uploaded' : 'pending',
            url: enrollment?.id_document_url || null,
        },
        back: {
            status: enrollment?.id_document_back_url ? 'uploaded' : 'pending',
            url: enrollment?.id_document_back_url || null,
        }
    };
  }, [enrollment]);

  const handleDownloadFile = (filePath: string) => {
    if (!filePath) return;

    try {
      const { data } = supabase.storage
        .from('receipts') // Assumindo que documentos de BI estão no bucket 'receipts'
        .getPublicUrl(filePath);
      
      if (data?.publicUrl) {
        window.open(data.publicUrl, '_blank');
      } else {
        throw new Error("URL não encontrada.");
      }
    } catch (error) {
      console.error('Error generating download URL:', error);
      toast.error('Erro ao gerar link de download.');
    }
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enrollment || isUploading) return;

    if (!selectedFileFront && biStatus.front.status === 'pending') {
        toast.error("Selecione o arquivo para a Frente do BI.");
        return;
    }
    if (!selectedFileBack && biStatus.back.status === 'pending') {
        toast.error("Selecione o arquivo para o Verso do BI.");
        return;
    }

    setIsUploading(true);
    const studentCode = enrollment.student_code;
    const enrollmentId = enrollment.id;
    let frontPath = enrollment.id_document_url;
    let backPath = enrollment.id_document_back_url;
    
    try {
        // 1. Upload da Frente (se novo arquivo selecionado)
        if (selectedFileFront) {
            frontPath = `${studentCode}/id_document_front_${enrollmentId}_${Date.now()}.${selectedFileFront.name.split('.').pop()}`;
            const { error: frontUploadError } = await supabase.storage
                .from('receipts')
                .upload(frontPath, selectedFileFront, { upsert: true });
            if (frontUploadError) throw frontUploadError;
        }

        // 2. Upload do Verso (se novo arquivo selecionado)
        if (selectedFileBack) {
            backPath = `${studentCode}/id_document_back_${enrollmentId}_${Date.now()}.${selectedFileBack.name.split('.').pop()}`;
            const { error: backUploadError } = await supabase.storage
                .from('receipts')
                .upload(backPath, selectedFileBack, { upsert: true });
            if (backUploadError) throw backUploadError;
        }

        // 3. Atualizar o registro da inscrição
        const { error: updateError } = await supabase
            .from('enrollments')
            .update({
                id_document_url: frontPath,
                id_document_back_url: backPath,
            })
            .eq('id', enrollmentId);

        if (updateError) throw updateError;

        toast.success("Documentos atualizados com sucesso!");
        setSelectedFileFront(null);
        setSelectedFileBack(null);
        refetch(); // Recarrega os dados da inscrição
    } catch (error) {
        console.error('Erro ao fazer upload:', error);
        toast.error("Erro ao enviar documentos. Tente novamente.");
    } finally {
        setIsUploading(false);
    }
  };

  const renderDocumentStatus = (title: string, status: DocumentStatus, fileState: File | null, setFileState: React.Dispatch<React.SetStateAction<File | null>>, fieldName: string) => {
    const isPending = status.status === 'pending';
    const isUploaded = status.status === 'uploaded';

    return (
        <div className="space-y-4 p-4 border rounded-lg">
            <div className="flex items-center justify-between">
                <h4 className="font-semibold">{title}</h4>
                {isUploaded ? (
                    <Badge className="bg-success hover:bg-success/90"><CheckCircle className="h-3 w-3 mr-1" /> Enviado</Badge>
                ) : (
                    <Badge variant="warning"><Clock className="h-3 w-3 mr-1" /> Pendente</Badge>
                )}
            </div>

            {isUploaded && (
                <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => handleDownloadFile(status.url!)}
                    className="w-full"
                >
                    <Download className="h-4 w-4 mr-2" /> Ver Documento
                </Button>
            )}

            {isPending || isUploaded ? (
                <div className="space-y-2 pt-2 border-t">
                    <label htmlFor={fieldName} className="text-sm font-medium block">
                        {isUploaded ? 'Substituir Documento:' : 'Fazer Upload:'}
                    </label>
                    <Input 
                        id={fieldName} 
                        type="file" 
                        accept=".jpg, .jpeg, .png, .pdf"
                        onChange={(e) => setFileState(e.target.files?.[0] || null)}
                        className="cursor-pointer"
                    />
                    {fileState && (
                        <p className="text-xs text-primary flex items-center">
                            <Info className="h-3 w-3 mr-1" /> Pronto para enviar: {fileState.name}
                        </p>
                    )}
                </div>
            ) : null}
        </div>
    );
  };

  if (isLoading) {
    return (
      <StudentLayout title="Documentos e Recursos">
        <div className="flex justify-center items-center h-40">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </StudentLayout>
    );
  }

  if (!enrollment) {
    return (
        <StudentLayout title="Documentos e Recursos">
            <div className="text-center p-10 bg-card rounded-lg shadow">
                <p className="text-lg text-destructive">Não foi possível carregar os dados da sua inscrição.</p>
            </div>
        </StudentLayout>
    );
  }

  const canUpload = biStatus.front.status === 'pending' || biStatus.back.status === 'pending' || selectedFileFront || selectedFileBack;

  return (
    <StudentLayout title="Documentos e Recursos">
      <div className="space-y-6">
        <p className="text-muted-foreground">Acesse e gerencie seus documentos de identificação e recursos do curso.</p>

        {/* Status do BI */}
        <Card>
            <CardHeader>
                <CardTitle className="text-xl">Documento de Identificação (BI/Passaporte)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <form onSubmit={handleUpload} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {renderDocumentStatus(
                            'Frente do Documento', 
                            biStatus.front, 
                            selectedFileFront, 
                            setSelectedFileFront, 
                            'file-front'
                        )}
                        {renderDocumentStatus(
                            'Verso do Documento', 
                            biStatus.back, 
                            selectedFileBack, 
                            setSelectedFileBack, 
                            'file-back'
                        )}
                    </div>
                    
                    <Button type="submit" className="w-full" disabled={isUploading || !canUpload}>
                        {isUploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
                        {isUploading ? 'A Enviar...' : 'Enviar Documentos Selecionados'}
                    </Button>
                </form>
            </CardContent>
        </Card>

        {/* Recursos do Curso (Mocked) */}
        <Card>
            <CardHeader>
                <CardTitle className="text-xl">Recursos do Curso</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {mockResources.map(doc => (
                    <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-4">
                            <FileText className="h-6 w-6 text-primary" />
                            <div>
                                <p className="font-semibold">{doc.name}</p>
                                <p className="text-sm text-muted-foreground">{doc.status}</p>
                            </div>
                        </div>
                        {doc.status === 'Disponível' ? (
                            <Button size="sm" onClick={() => toast.info(`Baixando ${doc.name}`)}>
                                <Download className="h-4 w-4 mr-2" /> Baixar
                            </Button>
                        ) : (
                            <Button size="sm" variant="outline" disabled>
                                <Clock className="h-4 w-4 mr-2" /> Pendente
                            </Button>
                        )}
                    </div>
                ))}
            </CardContent>
        </Card>
      </div>
    </StudentLayout>
  );
};

export default Documentos;