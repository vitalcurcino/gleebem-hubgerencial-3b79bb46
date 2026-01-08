import { useState } from "react";
import { format, startOfMonth, endOfMonth, startOfWeek, endOfWeek, addDays, isSameMonth, isSameDay, isToday } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface CompanyEvent {
  id: string;
  title: string;
  description: string | null;
  event_date: string;
  event_time: string | null;
  event_type: string;
  color: string | null;
}

interface DashboardCalendarProps {
  events: CompanyEvent[];
  onDateClick?: (date: Date) => void;
}

export function DashboardCalendar({ events, onDateClick }: DashboardCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const startDate = startOfWeek(monthStart, { weekStartsOn: 0 });
  const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });

  const getEventTypeColor = (type: string, customColor?: string | null) => {
    if (customColor) return customColor;
    const colors: Record<string, string> = {
      general: "bg-blue-500",
      meeting: "bg-purple-500",
      deadline: "bg-red-500",
      celebration: "bg-green-500",
      training: "bg-orange-500",
    };
    return colors[type] || "bg-primary";
  };

  const getEventsForDate = (date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd");
    return events.filter(event => event.event_date === dateStr);
  };

  const renderHeader = () => {
    return (
      <div className="flex items-center justify-between mb-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h3 className="font-semibold text-sm capitalize">
          {format(currentMonth, "MMMM yyyy", { locale: ptBR })}
        </h3>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    );
  };

  const renderDays = () => {
    const days = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
    return (
      <div className="grid grid-cols-7 gap-1 mb-2">
        {days.map(day => (
          <div key={day} className="text-center text-xs font-medium text-muted-foreground py-2">
            {day}
          </div>
        ))}
      </div>
    );
  };

  const renderCells = () => {
    const rows = [];
    let days = [];
    let day = startDate;

    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        const currentDay = day;
        const dayEvents = getEventsForDate(currentDay);
        const isCurrentMonth = isSameMonth(currentDay, monthStart);
        const isCurrentDay = isToday(currentDay);

        days.push(
          <TooltipProvider key={currentDay.toString()}>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => onDateClick?.(currentDay)}
                  disabled={!onDateClick}
                  className={cn(
                    "relative h-10 md:h-12 w-full rounded-lg text-sm transition-colors",
                    isCurrentMonth ? "text-foreground" : "text-muted-foreground/40",
                    isCurrentDay && "bg-primary text-primary-foreground font-bold",
                    !isCurrentDay && isCurrentMonth && "hover:bg-muted",
                    onDateClick && "cursor-pointer"
                  )}
                >
                  <span className="absolute top-1 left-1/2 -translate-x-1/2 text-xs">
                    {format(currentDay, "d")}
                  </span>
                  {dayEvents.length > 0 && (
                    <div className="absolute bottom-1 left-1/2 -translate-x-1/2 flex gap-0.5">
                      {dayEvents.slice(0, 3).map((event, idx) => (
                        <div
                          key={event.id}
                          className={cn(
                            "w-1.5 h-1.5 rounded-full",
                            getEventTypeColor(event.event_type, event.color)
                          )}
                        />
                      ))}
                      {dayEvents.length > 3 && (
                        <span className="text-[8px] text-muted-foreground">+{dayEvents.length - 3}</span>
                      )}
                    </div>
                  )}
                </button>
              </TooltipTrigger>
              {dayEvents.length > 0 && (
                <TooltipContent side="top" className="max-w-xs">
                  <div className="space-y-1">
                    {dayEvents.map(event => (
                      <div key={event.id} className="flex items-center gap-2">
                        <div className={cn("w-2 h-2 rounded-full", getEventTypeColor(event.event_type, event.color))} />
                        <span className="text-xs">{event.title}</span>
                        {event.event_time && (
                          <span className="text-xs text-muted-foreground">
                            {event.event_time.slice(0, 5)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </TooltipContent>
              )}
            </Tooltip>
          </TooltipProvider>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div key={day.toString()} className="grid grid-cols-7 gap-1">
          {days}
        </div>
      );
      days = [];
    }
    return <div className="space-y-1">{rows}</div>;
  };

  return (
    <div>
      {renderHeader()}
      {renderDays()}
      {renderCells()}
    </div>
  );
}
