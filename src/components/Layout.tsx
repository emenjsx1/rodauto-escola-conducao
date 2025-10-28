import React from "react";
import Header from "./Header";
import Footer from "./Footer";
import { MadeWithDyad } from "./made-with-dyad";
import VirtualAssistant from "./VirtualAssistant"; // Importando o assistente

interface LayoutProps {
  children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-grow">
        {children}
      </main>
      <Footer />
      
      {/* Floating Components */}
      <MadeWithDyad />
      <VirtualAssistant /> {/* Adicionando o assistente virtual */}
    </div>
  );
};

export default Layout;