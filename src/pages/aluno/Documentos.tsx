import React from 'react';
import StudentLayout from '@/components/StudentLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Download, Upload, Clock } from 'lucide-react';
import { Input } from '@/components/ui/input';

const mockDocuments = [
    { id: 1, name: 'Contrato de Inscrição', status: 'Disponível', link: '#' },
    { id: 2, name: 'Manual do Código de Estrada', status: 'Disponível', link: '#' },
    { id: 3, name: 'Certificado de Conclusão Teórica', status: 'Pendente', link: null },
];

const Documentos = () => {
  return (
    <StudentLayout title="Documentos e Recursos">
      <div className="space-y-6">
        <p className="text-muted-foreground">Acesse e baixe documentos importantes relacionados ao seu curso.</p>

        <Card>
            <CardHeader>
                <CardTitle className="text-xl">Meus Documentos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {mockDocuments.map(doc => (
                    <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-4">
                            <FileText className="h-6 w-6 text-primary" />
                            <div>
                                <p className="font-semibold">{doc.name}</p>
                                <p className="text-sm text-muted-foreground">{doc.status}</p>
                            </div>
                        </div>
                        {doc.status === 'Disponível' ? (
                            <Button size="sm" onClick={() => alert(`Baixando ${doc.name}`)}>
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

        <Card>
            <CardHeader>
                <CardTitle className="text-xl">Upload de Documentos Pessoais</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">Use esta seção para enviar documentos solicitados (Ex: Cópia do BI, Atestado Médico).</p>
                <div className="flex space-x-2">
                    <Input type="file" className="flex-1" />
                    <Button><Upload className="h-4 w-4 mr-2" /> Enviar</Button>
                </div>
            </CardContent>
        </Card>
      </div>
    </StudentLayout>
  );
};

export default Documentos;