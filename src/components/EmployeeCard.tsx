import { Employee } from "@/types/employee";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

interface EmployeeCardProps {
  employee: Employee;
  onClick: () => void;
}

export const EmployeeCard = ({ employee, onClick }: EmployeeCardProps) => {
  const initials = employee.displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <Card
      onClick={onClick}
      className={cn(
        "p-6 cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-xl",
        "flex flex-col items-center text-center gap-4 min-h-[200px] justify-center",
        "bg-card border-2",
        employee.clockedIn && "glow-success ring-2 ring-primary/20 border-primary/30"
      )}
    >
      <Avatar className="h-24 w-24 ring-4 ring-background shadow-lg">
        <AvatarImage src={employee.avatarUrl} alt={employee.displayName} />
        <AvatarFallback className="text-2xl font-semibold bg-secondary text-primary">
          {initials}
        </AvatarFallback>
      </Avatar>
      
      <div className="space-y-1 w-full">
        <h3 className="font-bold text-xl leading-tight">{employee.displayName}</h3>
        <p className="text-sm text-muted-foreground">{employee.title}</p>
      </div>
      
      <div
        className={cn(
          "text-xs font-semibold px-3 py-1.5 rounded-full",
          employee.clockedIn
            ? "bg-primary/10 text-primary"
            : "bg-muted text-muted-foreground"
        )}
      >
        {employee.clockedIn ? "● Clocked In" : "Clocked Out"}
      </div>
    </Card>
  );
};
