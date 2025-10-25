import { MessageCircle } from "lucide-react";
import React from "react";
import { cn } from "@/lib/utils";

const WHATSAPP_NUMBER = "258840000000"; // Placeholder number

interface WhatsAppFloatProps {
  className?: string;
}

const WhatsAppFloat: React.FC<WhatsAppFloatProps> = ({ className }) => {
  const handleClick = () => {
    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=Olá, gostaria de mais informações sobre os cursos da Rodauto.`,
      "_blank",
    );
  };

  return (
    <button
      onClick={handleClick}
      className={cn(
        "fixed bottom-6 right-6 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-medium transition-transform duration-300 hover:scale-105 animate-bounce",
        className,
      )}
      aria-label="Contactar via WhatsApp"
    >
      <MessageCircle size={28} />
    </button>
  );
};

export default WhatsAppFloat;