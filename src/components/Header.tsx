import React from "react";
import { Link } from "react-router-dom";
import { Menu, ChevronDown, GraduationCap, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { publicLinks, portalLinks } from "@/lib/navigation";
import { cn } from "@/lib/utils";

const NavLink: React.FC<{ href: string; label: string }> = ({ href, label }) => (
  <Link
    to={href}
    className="text-sm font-medium transition-colors hover:text-primary"
  >
    {label}
  </Link>
);

const Header: React.FC = () => {
  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-sm border-primary/10">
      <div className="container flex h-16 items-center justify-between px-4 md:px-8">
        {/* Logo */}
        <Link to="/" className="text-2xl font-bold text-primary font-heading">
          RODAUTO
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center space-x-6 lg:flex">
          {publicLinks.map((link) => (
            <NavLink key={link.href} {...link} />
          ))}

          {/* Portals Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="flex items-center space-x-1 text-sm font-medium">
                <span>Portais</span>
                <ChevronDown size={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {portalLinks.map((link) => (
                <DropdownMenuItem key={link.href} asChild>
                  <Link to={link.href} className="flex items-center">
                    {link.href === "/aluno" ? <GraduationCap className="mr-2 h-4 w-4" /> : <Lock className="mr-2 h-4 w-4" />}
                    {link.label}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          
          <Link to="/inscricao">
            <Button size="sm">Fazer Inscrição</Button>
          </Link>
        </nav>

        {/* Mobile Navigation */}
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="lg:hidden">
              <Menu className="h-6 w-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-[300px] sm:w-[400px]">
            <div className="flex flex-col space-y-4 pt-6">
              <Link to="/" className="text-2xl font-bold text-primary mb-4 font-heading">
                RODAUTO
              </Link>
              
              {publicLinks.map((link) => (
                <Link key={link.href} to={link.href} className="text-lg font-medium hover:text-primary">
                  {link.label}
                </Link>
              ))}

              <div className="pt-4 border-t mt-4 space-y-2">
                <h4 className="text-sm font-semibold text-muted-foreground">Acesso Restrito</h4>
                {portalLinks.map((link) => (
                  <Link key={link.href} to={link.href} className="flex items-center text-base hover:text-primary">
                    {link.href === "/aluno" ? <GraduationCap className="mr-2 h-4 w-4" /> : <Lock className="mr-2 h-4 w-4" />}
                    {link.label}
                  </Link>
                ))}
              </div>

              <Link to="/inscricao" className="mt-6">
                <Button className="w-full">Fazer Inscrição</Button>
              </Link>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
};

export default Header;