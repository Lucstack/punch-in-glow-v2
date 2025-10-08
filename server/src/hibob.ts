import { env } from "./env.js";
import type { Employee } from "./db.js";

interface HiBobEmployee {
  id: string;
  displayName?: string;
  firstName?: string;
  surname?: string;
  work?: {
    title?: string;
    department?: string;
  };
  avatarUrl?: string;
}

export async function fetchEmployees(): Promise<Employee[]> {
  // Use the search endpoint to get all employees with department info
  const basicToken = Buffer.from(
    `${env.HIBOB_SERVICE_USER_ID}:${env.HIBOB_API_KEY}`
  ).toString("base64");

  const response = await fetch("https://api.hibob.com/v1/people/search", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basicToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fields: [
        "root.id",
        "root.firstName",
        "root.lastName",
        "root.displayName",
        "work.title",
        "work.department",
        "root.avatarUrl",
      ],
      humanReadable: "REPLACE",
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`HiBob API error response: ${errorText}`);
    throw new Error(
      `HiBob API error: ${response.status} ${response.statusText}`
    );
  }

  const data = (await response.json()) as { employees: HiBobEmployee[] };
  console.log(`HiBob returned ${data.employees?.length || 0} employees`);

  if (data.employees && data.employees.length > 0) {
    console.log(
      "Sample employee data:",
      JSON.stringify(data.employees[0], null, 2)
    );

    // Filter for People department employees
    const peopleEmployees = data.employees.filter(
      (emp) => emp.work?.department === "People"
    );

    console.log(
      `Found ${peopleEmployees.length} employees in People department`
    );

    if (peopleEmployees.length > 0) {
      return peopleEmployees.map((emp) => ({
        id: emp.id,
        displayName:
          emp.displayName ||
          `${emp.firstName || ""} ${emp.surname || ""}`.trim() ||
          "Unknown",
        title: emp.work?.title || "No title",
        avatarUrl: emp.avatarUrl || null,
      }));
    } else {
      console.warn(
        "⚠️  No employees found in People department, returning all employees"
      );
      // Fallback to all employees if no People department employees found
      return data.employees.map((emp) => ({
        id: emp.id,
        displayName:
          emp.displayName ||
          `${emp.firstName || ""} ${emp.surname || ""}`.trim() ||
          "Unknown",
        title: emp.work?.title || "No title",
        avatarUrl: emp.avatarUrl || null,
      }));
    }
  }

  console.warn("⚠️  No employees returned from HiBob API");
  return [];
}

export async function sendPunchToHibob(
  employeeId: string,
  action: "IN" | "OUT",
  timestamp: string
): Promise<void> {
  const clockInOut = action === "IN" ? "clockIn" : "clockOut";

  const response = await fetch(
    `https://api.hibob.com/v1/timetracking/employees/${employeeId}/entries`,
    {
      method: "POST",
      headers: {
        Authorization: env.HIBOB_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        [clockInOut]: timestamp,
        note: "Punch-in-glow tablet",
      }),
    }
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `HiBob punch API error: ${response.status} ${response.statusText} - ${text}`
    );
  }
}
