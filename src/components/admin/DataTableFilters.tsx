import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Calendar as CalendarIcon, Search, X } from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { cn } from '@/lib/utils';

interface DataTableFiltersProps {
  searchTerm: string;
  onSearchChange: (term: string) => void;
  dateFilter: Date | undefined;
  onDateFilterChange: (date: Date | undefined) => void;
  placeholder?: string;
  onClear: () => void;
}

const DataTableFilters: React.FC<DataTableFiltersProps> = ({
  searchTerm,
  onSearchChange,
  dateFilter,
  onDateFilterChange,
  placeholder = "Pesquisar por nome ou código...",
  onClear,
}) => {
  return (
    <div className="flex flex-col md:flex-row gap-4 mb-6 items-center">
      {/* Search Input */}
      <div className="relative flex-1 w-full md:w-auto">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder={placeholder}
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-10 pr-8"
        />
        {searchTerm && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            onClick={() => onSearchChange("")}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Date Filter */}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant={"outline"}
            className={cn(
              "w-full md:w-[240px] justify-start text-left font-normal",
              !dateFilter && "text-muted-foreground"
            )}
          >
            <CalendarIcon className="mr-2 h-4 w-4" />
            {dateFilter ? format(dateFilter, "dd/MM/yyyy", { locale: ptBR }) : "Filtrar por Data"}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="end">
          <Calendar
            mode="single"
            selected={dateFilter}
            onSelect={onDateFilterChange}
            initialFocus
            locale={ptBR}
          />
          {dateFilter && (
            <div className="p-2 border-t">
                <Button variant="ghost" className="w-full" onClick={() => onDateFilterChange(undefined)}>
                    <X className="h-4 w-4 mr-2" /> Limpar Filtro de Data
                </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>
      
      {/* Clear All Button */}
      {(searchTerm || dateFilter) && (
        <Button variant="outline" onClick={onClear} className="w-full md:w-auto">
            Limpar Filtros
        </Button>
      )}
    </div>
  );
};

export default DataTableFilters;