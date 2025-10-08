import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { EmployeeCard } from "@/components/EmployeeCard";
import { SyncIndicator } from "@/components/SyncIndicator";
import { Employee } from "@/types/employee";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

export const EmployeeGrid = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchEmployees = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/employees-with-state");
      if (!response.ok) {
        throw new Error("Failed to fetch employees");
      }
      const data = await response.json();
      setEmployees(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load employees"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  // Refresh data when user navigates back to this page
  useEffect(() => {
    if (location.pathname === '/') {
      fetchEmployees();
    }
  }, [location.pathname]);

  // Also refresh when component becomes visible (fallback)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchEmployees();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  const filteredEmployees = employees.filter(
    (emp) =>
      emp.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleEmployeeClick = (employeeId: string) => {
    navigate(`/employee/${employeeId}`);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b-2 border-primary/10 bg-card shadow-md sticky top-0 z-10">
        <div className="container mx-auto px-6 py-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-xl bg-primary flex items-center justify-center text-white font-bold text-xl shadow-lg">
                HB
              </div>
              <h1 className="text-4xl font-bold text-foreground">Time Clock</h1>
            </div>
            <SyncIndicator />
          </div>

          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search employees..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12 text-lg"
            />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        {loading && (
          <div className="text-center py-20">
            <p className="text-2xl text-muted-foreground">
              Loading employees...
            </p>
          </div>
        )}

        {error && (
          <div className="text-center py-20">
            <p className="text-2xl text-red-500">Error: {error}</p>
          </div>
        )}

        {!loading && !error && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
              {filteredEmployees.map((employee) => (
                <EmployeeCard
                  key={employee.id}
                  employee={employee}
                  onClick={() => handleEmployeeClick(employee.id)}
                />
              ))}
            </div>

            {filteredEmployees.length === 0 && (
              <div className="text-center py-20">
                <p className="text-2xl text-muted-foreground">
                  No employees found
                </p>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
};
