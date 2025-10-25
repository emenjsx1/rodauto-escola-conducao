import React from "react";
import { Link } from "react-router-dom";
import { Facebook, Instagram, Linkedin, Phone, Mail, MapPin } from "lucide-react";
import { publicLinks, portalLinks, courseCategories } from "@/lib/navigation";

const Footer: React.FC = () => {
  return (
    <footer className="border-t border-gray-300 bg-muted mt-12">
      <div className="container mx-auto px-4 py-12 md:py-16">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4 lg:grid-cols-4">
          
          {/* Coluna 1: Sobre a RODAUTO */}
          <div>
            <h3 className="text-xl font-bold text-primary mb-4 font-heading">RODAUTO</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Formando condutores responsáveis e seguros em Moçambique.
            </p>
            <div className="flex space-x-4">
              <a href="#" aria-label="Facebook" className="text-muted-foreground hover:text-primary transition-colors">
                <Facebook size={20} />
              </a>
              <a href="#" aria-label="Instagram" className="text-muted-foreground hover:text-primary transition-colors">
                <Instagram size={20} />
              </a>
              <a href="#" aria-label="LinkedIn" className="text-muted-foreground hover:text-primary transition-colors">
                <Linkedin size={20} />
              </a>
            </div>
          </div>

          {/* Coluna 2: Navegação */}
          <div>
            <h4 className="text-lg font-semibold mb-4 font-heading">Navegação</h4>
            <ul className="space-y-2">
              {publicLinks.map((link) => (
                <li key={link.href}>
                  <Link to={link.href} className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Coluna 3: Cursos e Portais */}
          <div>
            <h4 className="text-lg font-semibold mb-4 font-heading">Cursos & Portais</h4>
            <ul className="space-y-2">
              {courseCategories.slice(0, 4).map((course) => (
                <li key={course.category}>
                  <Link to="/cursos" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                    {course.label}
                  </Link>
                </li>
              ))}
              <li className="pt-2 border-t border-gray-300 mt-2">
                {portalLinks.map((link) => (
                    <Link key={link.href} to={link.href} className="block text-sm font-medium text-primary hover:underline mt-1">
                        {link.label}
                    </Link>
                ))}
              </li>
            </ul>
          </div>

          {/* Coluna 4: Contacto */}
          <div>
            <h4 className="text-lg font-semibold mb-4 font-heading">Contacto</h4>
            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-center">
                <Phone size={16} className="mr-2 text-primary" />
                <span>+258 84 XXX XXX / +258 82 XXX XXX</span>
              </li>
              <li className="flex items-center">
                <Mail size={16} className="mr-2 text-primary" />
                <span>info@rodauto.co.mz</span>
              </li>
              <li className="flex items-start">
                <MapPin size={16} className="mr-2 mt-1 text-primary flex-shrink-0" />
                <span>Avenida Julius Nyerere, nº 123, Maputo</span>
              </li>
              <li className="pt-2">
                <p className="font-medium text-foreground">Horário:</p>
                <p>Seg-Sex: 08:00 - 18:00</p>
                <p>Sáb: 08:00 - 13:00</p>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 border-t border-gray-300 pt-6 text-center text-sm text-muted-foreground">
          <p>
            Copyright © {new Date().getFullYear()} RODAUTO. Todos os direitos reservados.
          </p>
          <div className="mt-2 space-x-4">
            <Link to="#" className="hover:text-primary">Política de Privacidade</Link>
            <Link to="#" className="hover:text-primary">Termos de Uso</Link>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;