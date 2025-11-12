import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface GalleryItem {
  id: number;
  url: string;
  alt: string;
}

// Mock de dados de galeria usando picsum.photos para imagens de carros/estradas
const MOCK_GALLERY_ITEMS: GalleryItem[] = [
  { id: 1, url: 'https://picsum.photos/id/1080/600/400', alt: 'Carro de instrução' },
  { id: 2, url: 'https://picsum.photos/id/1015/600/400', alt: 'Estrada aberta' },
  { id: 3, url: 'https://picsum.photos/id/1040/600/400', alt: 'Vista do painel' },
  { id: 4, url: 'https://picsum.photos/id/1062/600/400', alt: 'Instrutor e aluno' },
  { id: 5, url: 'https://picsum.photos/id/1074/600/400', alt: 'Sinalização de trânsito' },
  { id: 6, url: 'https://picsum.photos/id/1079/600/400', alt: 'Aula prática na cidade' },
];

const GallerySection: React.FC = () => {
  return (
    <section className="container mx-auto py-16">
      <h2 className="text-3xl md:text-4xl font-bold mb-12 font-heading text-center text-primary">
        Nossa Galeria
      </h2>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {MOCK_GALLERY_ITEMS.map((item) => (
          <Card key={item.id} className="overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-300">
            <CardContent className="p-0">
              <img
                src={item.url}
                alt={item.alt}
                className="w-full h-48 object-cover transition-transform duration-500 hover:scale-105"
                loading="lazy"
              />
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  );
};

export default GallerySection;