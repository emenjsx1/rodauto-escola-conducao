import { supabase } from './client';
import { toast } from 'sonner';

/**
 * Converte um objeto File para Base64.
 */
function fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => {
            // Remove o prefixo 'data:image/png;base64,'
            const base64String = (reader.result as string).split(',')[1];
            resolve(base64String);
        };
        reader.onerror = error => reject(error);
    });
}

/**
 * Faz o upload de um arquivo para o Supabase Storage usando a Edge Function 'upload-document'.
 * A Edge Function usa a Service Role Key, ignorando as políticas de RLS do Storage.
 * 
 * @param file O objeto File a ser enviado.
 * @param filePath O caminho completo no bucket (ex: 'student_code/document.pdf').
 * @returns O caminho do arquivo se for bem-sucedido, ou null se falhar.
 */
export async function uploadFileViaEdgeFunction(file: File, filePath: string): Promise<string | null> {
    try {
        const fileBase64 = await fileToBase64(file);
        
        const payload = {
            fileBase64,
            filePath,
            contentType: file.type,
        };

        const { data, error } = await supabase.functions.invoke('upload-document', {
            body: payload,
            method: 'POST',
        });

        if (error) {
            console.error('Edge Function Error:', error);
            
            let errorMessage = "Erro ao fazer upload do documento via Edge Function.";
            
            // Tenta extrair a mensagem de erro detalhada do corpo da resposta 500
            if ('context' in error && error.context?.body?.error) {
                errorMessage = `Erro interno do servidor: ${error.context.body.error}`;
            } else if (error.message) {
                errorMessage = `Erro de invocação: ${error.message}`;
            }
            
            toast.error(errorMessage);
            return null;
        }
        
        if (data?.filePath) {
            return data.filePath;
        }
        
        // Se a Edge Function retornar um erro no corpo (status 200, mas erro interno)
        if (data?.error) {
            console.error('Edge Function Internal Error:', data.error);
            toast.error(`Erro interno no upload: ${data.error}`);
            return null;
        }

        return null;

    } catch (e) {
        console.error('Error during file upload process:', e);
        toast.error("Erro ao preparar o arquivo para upload.");
        return null;
    }
}