import React from 'react';

const Inscricao = () => {
  return (
    <div className="container mx-auto py-12 px-4">
      <h1 className="text-4xl font-bold mb-4 text-primary">Sistema de Inscrição Online</h1>
      <p className="text-lg text-muted-foreground mb-8">
        Preencha o formulário abaixo para iniciar a sua jornada na RODAUTO.
      </p>
      
      <div className="bg-card p-8 rounded-lg shadow-lg">
        <p className="text-center text-xl text-red-500">
          [FORMULÁRIO DE INSCRIÇÃO SERÁ IMPLEMENTADO AQUI]
        </p>
        <p className="text-center mt-4 text-muted-foreground">
          (Dados Pessoais, Dados do Curso, Upload de Documentos)
        </p>
      </div>
    </div>
  );
};

export default Inscricao;