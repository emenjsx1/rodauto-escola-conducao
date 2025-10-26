import React from 'react';

const Sobre = () => {
  return (
    <div className="container mx-auto py-12 px-4">
      <h1 className="text-4xl font-bold mb-4 text-primary">Sobre Nós</h1>
      <p className="text-lg text-muted-foreground mb-8">
        Conheça a história, missão e valores da RODAUTO, a sua escola de condução de confiança em Moçambique.
      </p>
      <div className="space-y-6">
        <p>
          A RODAUTO nasceu com o propósito de formar condutores responsáveis e seguros. Acreditamos que a educação rodoviária é fundamental para a segurança nas estradas.
        </p>
        <p>
          Nossa missão é oferecer um ensino de qualidade, com instrutores certificados e uma metodologia comprovada, garantindo que cada aluno esteja totalmente preparado para os desafios da condução.
        </p>
      </div>
    </div>
  );
};

export default Sobre;