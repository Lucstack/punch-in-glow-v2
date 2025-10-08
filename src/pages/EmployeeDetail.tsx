import { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ArrowLeft, CheckCircle2, Clock } from "lucide-react";
import { Employee } from "@/types/employee";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const EmployeeDetail = () => {
  const { employeeId } = useParams<{ employeeId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [isPulsing, setIsPulsing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployee = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/employees-with-state");
      if (!response.ok) {
        throw new Error("Failed to fetch employees");
      }
      const employees = await response.json();
      const found = employees.find((emp: Employee) => emp.id === employeeId);
      if (found) {
        setEmployee(found);
      } else {
        navigate("/");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load employee"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployee();
  }, [employeeId, navigate]);

  // Refresh employee data when navigating to this page
  useEffect(() => {
    if (location.pathname.startsWith('/employee/')) {
      fetchEmployee();
    }
  }, [location.pathname]);

  const handlePunch = async () => {
    if (!employee) return;

    setIsPulsing(true);
    setShowSuccess(true);

    // Optimistically update the UI immediately
    const newStatus = !employee.clockedIn;
    setEmployee({ ...employee, clockedIn: newStatus });

    const message = newStatus
      ? `Welcome back, ${
          employee.displayName.split(" ")[0]
        }! Enjoy your shift!`
      : `See you next time, ${employee.displayName.split(" ")[0]}!`;

    toast.success(message, {
      duration: 3000,
    });

    try {
      const response = await fetch("/api/punch", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ employeeId: employee.id }),
      });

      if (!response.ok) {
        throw new Error("Failed to punch");
      }

      // Server confirmed the punch, no need to revert UI
    } catch (err) {
      // Revert the optimistic update on error
      setEmployee({ ...employee, clockedIn: !newStatus });
      toast.error("Failed to punch. Please try again.", {
        duration: 3000,
      });
    } finally {
      setIsPulsing(false);

      setTimeout(() => {
        setShowSuccess(false);
      }, 1500);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-2xl text-muted-foreground">Loading employee...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-2xl text-red-500">Error: {error}</p>
      </div>
    );
  }

  if (!employee) {
    return null;
  }

  const initials = employee.displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="border-b-2 border-primary/10 bg-card shadow-md">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="gap-2 text-lg hover:bg-secondary"
          >
            <ArrowLeft className="h-5 w-5" />
            Back to Employees
          </Button>
          <div className="flex items-center gap-2">
            <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center text-white font-bold shadow-md">
              HB
            </div>
            <span className="font-bold text-xl">HiBob Time Clock</span>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-8">
        <div className="max-w-2xl w-full space-y-12 text-center">
          <div className="space-y-6">
            <Avatar
              className={cn(
                "h-40 w-40 mx-auto ring-8 ring-background shadow-2xl transition-all duration-300",
                employee.clockedIn && "glow-success ring-primary/30"
              )}
            >
              <AvatarImage
                src={employee.avatarUrl}
                alt={employee.displayName}
              />
              <AvatarFallback className="text-5xl font-bold bg-secondary text-primary">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="space-y-2">
              <h1 className="text-5xl font-bold">{employee.displayName}</h1>
              <p className="text-2xl text-muted-foreground">{employee.title}</p>
            </div>

            <div
              className={cn(
                "inline-flex items-center gap-2 text-lg font-semibold px-6 py-3 rounded-full shadow-sm",
                employee.clockedIn
                  ? "bg-primary/10 text-primary"
                  : "bg-secondary text-primary"
              )}
            >
              <Clock className="h-5 w-5" />
              {employee.clockedIn
                ? "Currently Clocked In"
                : "Currently Clocked Out"}
            </div>
          </div>

          <div className="relative">
            <Button
              onClick={handlePunch}
              size="lg"
              className={cn(
                "h-32 text-3xl font-bold px-16 rounded-2xl shadow-2xl transition-all duration-300 hover:scale-105",
                "bg-primary hover:bg-primary/90 text-primary-foreground",
                isPulsing && "pulse-success"
              )}
            >
              {employee.clockedIn ? "Clock Out" : "Clock In"}
            </Button>

            {showSuccess && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <CheckCircle2 className="h-16 w-16 text-success animate-scale-in" />
              </div>
            )}
          </div>

          <p className="text-muted-foreground text-lg">
            Synced automatically within 1 minute
          </p>
        </div>
      </main>
    </div>
  );
};
