import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, Upload, XCircle, Loader2, FileText } from 'lucide-react';
import { useStudentEnrollment } from '@/hooks/use-student-enrollment';
import { useAuth } from '@/hooks/use-auth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { EnrollmentData } from '@/types/enrollment'; // Importando o tipo centralizado
import Layout from '@/components/Layout'; // Importando Layout

interface DocumentStatus {
    status: 'pending' | 'uploaded' | 'error';
    url: string | null;
}

interface DocumentState {
    front: DocumentStatus;
    back: DocumentStatus;
    receipt: DocumentStatus;
}

const navItems = [
    { path: '/aluno/dashboard', label: 'Dashboard' },
    { path: '/aluno/aulas', label: 'Aulas' },
    { path: '/aluno/exames', label: 'Exames' },
    { path: '/aluno/documentos', label: 'Documentos' },
];

const Documentos: React.FC = () => {
    const { user } = useAuth();
    const studentCode = user?.user_metadata?.student_code;
    const { data: enrollment, isLoading, refetch } = useStudentEnrollment(studentCode || '');
    const [isUploading, setIsUploading] = useState(false);

    const documentState: DocumentState = useMemo(() => {
        if (!enrollment) {
            return {
                front: { status: 'pending', url: null },
                back: { status: 'pending', url: null },
                receipt: { status: 'pending', url: null },
            };
        }

        return {
            front: {
                // CORREÇÃO 9 & 10: Propriedades corrigidas
                status: enrollment.id_document_url ? 'uploaded' : 'pending',
                url: enrollment.id_document_url || null,
            },
            back: {
                // CORREÇÃO 11 & 12: Propriedades corrigidas
                status: enrollment.id_document_back_url ? 'uploaded' : 'pending',
                url: enrollment.id_document_back_url || null,
            },
            receipt: {
                status: enrollment.payment_receipt_url ? 'uploaded' : 'pending',
                url: enrollment.payment_receipt_url || null,
            },
        };
    }, [enrollment]);

    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>, documentType: 'front' | 'back' | 'receipt') => {
        const file = event.target.files?.[0];
        if (!file || !enrollment) return;

        setIsUploading(true);
        const toastId = toast.loading(`A carregar documento (${documentType})...`);

        const enrollmentId = enrollment.id;
        // CORREÇÃO 13 & 14: Propriedades corrigidas
        let frontPath = enrollment.id_document_url;
        let backPath = enrollment.id_document_back_url;
        let receiptPath = enrollment.payment_receipt_url;

        const fileExtension = file.name.split('.').pop();
        const bucket = 'documents';
        let filePath = '';
        let dbField: keyof EnrollmentData;

        switch (documentType) {
            case 'front':
                filePath = `${enrollmentId}/id_front_${Date.now()}.${fileExtension}`;
                dbField = 'id_document_url';
                break;
            case 'back':
                filePath = `${enrollmentId}/id_back_${Date.now()}.${fileExtension}`;
                dbField = 'id_document_back_url';
                break;
            case 'receipt':
                filePath = `${enrollmentId}/receipt_${Date.now()}.${fileExtension}`;
                dbField = 'payment_receipt_url';
                break;
            default:
                toast.error('Tipo de documento inválido.');
                setIsUploading(false);
                toast.dismiss(toastId);
                return;
        }

        try {
            // 1. Upload do arquivo
            const { data: uploadData, error: uploadError } = await supabase.storage
                .from(bucket)
                .upload(filePath, file, {
                    cacheControl: '3600',
                    upsert: false,
                });

            if (uploadError) throw uploadError;

            // 2. Obter URL pública
            const { data: urlData } = supabase.storage
                .from(bucket)
                .getPublicUrl(uploadData.path);

            const publicUrl = urlData.publicUrl;

            // 3. Atualizar o registro do aluno no banco de dados
            const updatePayload: Partial<EnrollmentData> = {
                [dbField]: publicUrl,
            };

            const { error: dbError } = await supabase
                .from('enrollments')
                .update(updatePayload)
                .eq('id', enrollmentId);

            if (dbError) throw dbError;

            // 4. Se houver um arquivo antigo, tentar removê-lo (opcional, para limpeza)
            let oldPath: string | null = null;
            if (documentType === 'front' && frontPath) oldPath = frontPath.split(bucket + '/')[1];
            if (documentType === 'back' && backPath) oldPath = backPath.split(bucket + '/')[1];
            if (documentType === 'receipt' && receiptPath) oldPath = receiptPath.split(bucket + '/')[1];

            if (oldPath) {
                // Não precisamos esperar por isso, é apenas limpeza
                supabase.storage.from(bucket).remove([oldPath]).catch(console.error);
            }

            toast.success(`Documento carregado com sucesso!`, { id: toastId });
            refetch(); // Recarrega os dados para atualizar o estado
        } catch (error) {
            console.error('Erro no upload:', error);
            toast.error('Falha ao carregar o documento. Tente novamente.', { id: toastId });
        } finally {
            setIsUploading(false);
        }
    };

    const renderDocumentCard = (title: string, type: 'front' | 'back' | 'receipt', status: DocumentStatus) => {
        const isUploaded = status.status === 'uploaded';
        const icon = isUploaded ? <CheckCircle className="h-6 w-6 text-green-500" /> : <XCircle className="h-6 w-6 text-red-500" />;
        const statusText = isUploaded ? 'Carregado' : 'Pendente';

        return (
            <Card className="flex flex-col justify-between">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-lg font-semibold">{title}</CardTitle>
                    {icon}
                </CardHeader>
                <CardContent>
                    <p className="text-sm text-muted-foreground mb-4">Status: {statusText}</p>
                    
                    {isUploaded && status.url && (
                        <a 
                            href={status.url} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="text-sm text-primary hover:underline flex items-center mb-4"
                        >
                            <FileText className="h-4 w-4 mr-2" /> Ver Documento
                        </a>
                    )}

                    <label htmlFor={`file-upload-${type}`} className="block">
                        <Button 
                            asChild 
                            variant="outline" 
                            className="w-full cursor-pointer"
                            disabled={isUploading}
                        >
                            <div>
                                {isUploading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Upload className="h-4 w-4 mr-2" />}
                                {isUploaded ? 'Substituir Documento' : 'Carregar Documento'}
                            </div>
                        </Button>
                    </label>
                    <input
                        id={`file-upload-${type}`}
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={(e) => handleFileUpload(e, type)}
                        className="hidden"
                        disabled={isUploading}
                    />
                </CardContent>
            </Card>
        );
    };

    return (
        <Layout title="Aluno" navItems={navItems}>
            <div className="p-6 max-w-4xl mx-auto">
                <h1 className="text-3xl font-bold mb-6">Meus Documentos</h1>
                <p className="text-muted-foreground mb-8">Carregue os documentos necessários para a sua inscrição. Certifique-se de que os ficheiros estão legíveis.</p>

                {isLoading ? (
                    <div className="flex justify-center items-center h-40">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {renderDocumentCard('BI/Cédula (Frente)', 'front', documentState.front)}
                        {renderDocumentCard('BI/Cédula (Verso)', 'back', documentState.back)}
                        {renderDocumentCard('Comprovativo de Pagamento', 'receipt', documentState.receipt)}
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default Documentos;