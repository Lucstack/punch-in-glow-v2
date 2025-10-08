import express from "express";
import cors from "cors";
import { z } from "zod";
import { env } from "./env.js";
import {
  db,
  seedSchema,
  upsertEmployees,
  listPeopleDeptEmployees,
  setLastAction,
  replaceEmployees,
  cleanupOrphanState,
} from "./db.js";
import { fetchEmployees } from "./hibob.js";
import { queuePunch } from "./queue.js";
import { flushOnce } from "./flush.js";

const app = express();
app.use(cors());
app.use(express.json());

seedSchema();

// Health check endpoint
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Avoid 404 noise when hitting server endpoints in a browser
app.get("/favicon.ico", (req, res) => res.status(204).end());

async function refreshEmployees(): Promise<void> {
  try {
    const employees = await fetchEmployees();
    // Replace all employees to avoid lingering test records
    replaceEmployees(employees);
    cleanupOrphanState();
    console.log(`👥 Employees fetched: ${employees.length}`);
  } catch (e) {
    console.error("❌ Failed to refresh employees:", e);
  }
}

// Initial refresh + interval (15m)
refreshEmployees();
setInterval(refreshEmployees, 15 * 60 * 1000);

// Flush at the top of every minute
function scheduleNextMinute() {
  const now = new Date();
  const nextMinute = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate(),
    now.getHours(),
    now.getMinutes() + 1,
    0,
    0
  );
  const delay = nextMinute.getTime() - now.getTime();

  setTimeout(() => {
    flushOnce().catch((e) => console.error("❌ Flush error:", e));
    scheduleNextMinute(); // Schedule the next minute
  }, delay);
}

scheduleNextMinute();

// API: Get employees list
app.get("/api/employees", (req, res) => {
  try {
    const rows = listPeopleDeptEmployees();
    const mapped = rows.map((r) => ({
      id: r.id,
      displayName: r.displayName,
      title: r.title,
      avatarUrl: r.avatarUrl,
    }));
    res.json(mapped);
  } catch (error) {
    console.error("❌ Error fetching employees:", error);
    res.status(500).json({ error: "Failed to fetch employees" });
  }
});

// Request validation schema
const punchRequestSchema = z.object({
  employeeId: z.string().min(1, "employeeId is required"),
});

// API: Queue a punch
app.post("/api/punch", (req, res) => {
  try {
    const parsed = punchRequestSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid request",
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const { employeeId } = parsed.data;
    const { action, ts } = queuePunch(employeeId, "tablet");
    console.log(`🕒 Queued punch ${action} for ${employeeId} at ${ts}`);

    const nextFlushAt = new Date(Date.now() + 60 * 1000).toISOString();
    return res.json({ status: "queued", action, nextFlushAt });
  } catch (error) {
    console.error("❌ Error queuing punch:", error);
    res.status(500).json({ error: "Failed to queue punch" });
  }
});

// API: Get employees with their punch state
app.get("/api/employees-with-state", (req, res) => {
  try {
    const employees = listPeopleDeptEmployees();
    const punchStates = db.prepare("SELECT * FROM punch_state").all() as Array<{
      employeeId: string;
      lastAction: string;
      lastTs: string;
    }>;

    const stateMap = new Map(punchStates.map((s) => [s.employeeId, s]));

    const employeesWithState = employees.map((emp) => ({
      ...emp,
      clockedIn: stateMap.get(emp.id)?.lastAction === "IN" || false,
      lastPunchTime: stateMap.get(emp.id)?.lastTs || null,
    }));

    res.json(employeesWithState);
  } catch (error) {
    console.error("❌ Error fetching employees with state:", error);
    res.status(500).json({ error: "Failed to fetch employee states" });
  }
});

// Debug endpoints
app.get("/api/debug/queue", (req, res) => {
  try {
    const rows = db
      .prepare("SELECT * FROM punch_queue ORDER BY id DESC LIMIT 100")
      .all();
    res.json(rows);
  } catch (error) {
    console.error("❌ Error fetching queue:", error);
    res.status(500).json({ error: "Failed to fetch queue" });
  }
});

app.get("/api/debug/state", (req, res) => {
  try {
    const rows = db.prepare("SELECT * FROM punch_state").all();
    res.json(rows);
  } catch (error) {
    console.error("❌ Error fetching state:", error);
    res.status(500).json({ error: "Failed to fetch state" });
  }
});

app.post("/api/debug/refresh-employees", async (req, res) => {
  try {
    await refreshEmployees();
    res.json({ status: "ok", message: "Employees refreshed" });
  } catch (error) {
    console.error("❌ Error refreshing employees:", error);
    res.status(500).json({ error: "Failed to refresh employees" });
  }
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// Error handler
app.use(
  (
    err: Error,
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    console.error("❌ Unhandled error:", err);
    res.status(500).json({ error: "Internal server error" });
  }
);

app.listen(Number(env.PORT), () => {
  console.log(`🔥 Server listening on http://localhost:${env.PORT}`);
  console.log(`📊 Environment: ${env.NODE_ENV}`);
});
