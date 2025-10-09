import Database from 'better-sqlite3';
import { env } from './env.js';

export const db = new Database(env.DATABASE_PATH);

// Enable WAL mode for better concurrent access
db.pragma('journal_mode = WAL');

export interface Employee {
  id: string;
  displayName: string;
  title: string;
  avatarUrl: string | null;
}

export interface PunchState {
  employeeId: string;
  lastAction: 'IN' | 'OUT';
  lastTs: string;
}

export interface PunchQueue {
  id: number;
  employeeId: string;
  action: 'IN' | 'OUT';
  ts: string;
  source: string;
}

export function seedSchema(): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS employees (
      id TEXT PRIMARY KEY,
      displayName TEXT NOT NULL,
      title TEXT NOT NULL,
      avatarUrl TEXT
    );

    CREATE TABLE IF NOT EXISTS punch_state (
      employeeId TEXT PRIMARY KEY,
      lastAction TEXT NOT NULL CHECK(lastAction IN ('IN', 'OUT')),
      lastTs TEXT NOT NULL,
      FOREIGN KEY (employeeId) REFERENCES employees(id)
    );

    CREATE TABLE IF NOT EXISTS punch_queue (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      employeeId TEXT NOT NULL,
      action TEXT NOT NULL CHECK(action IN ('IN', 'OUT')),
      ts TEXT NOT NULL,
      source TEXT NOT NULL,
      FOREIGN KEY (employeeId) REFERENCES employees(id)
    );

    CREATE INDEX IF NOT EXISTS idx_punch_queue_ts ON punch_queue(ts);
  `);
}

export function upsertEmployees(employees: Employee[]): void {
  const stmt = db.prepare(`
    INSERT INTO employees (id, displayName, title, avatarUrl)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      displayName = excluded.displayName,
      title = excluded.title,
      avatarUrl = excluded.avatarUrl
  `);

  const transaction = db.transaction((emps: Employee[]) => {
    for (const emp of emps) {
      stmt.run(emp.id, emp.displayName, emp.title, emp.avatarUrl);
    }
  });

  transaction(employees);
}

export function replaceEmployees(employees: Employee[]): void {
  const stmt = db.prepare(`
    INSERT INTO employees (id, displayName, title, avatarUrl)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      displayName = excluded.displayName,
      title = excluded.title,
      avatarUrl = excluded.avatarUrl
  `);

  const tx = db.transaction((emps: Employee[]) => {
    // Upsert all employees (no need to delete first - just update)
    for (const emp of emps) {
      stmt.run(emp.id, emp.displayName, emp.title, emp.avatarUrl);
    }
    // Then clean up any employees that are no longer in the list
    const employeeIds = emps.map(e => e.id).join(',');
    if (employeeIds) {
      db.prepare(
        `DELETE FROM employees WHERE id NOT IN (${emps
          .map(() => '?')
          .join(',')})`
      ).run(...emps.map(e => e.id));
    }
  });

  tx(employees);
}

export function cleanupOrphanState(): void {
  // Remove any state or queued punches that reference non-existent employees
  db.prepare(
    'DELETE FROM punch_state WHERE employeeId NOT IN (SELECT id FROM employees)'
  ).run();
  db.prepare(
    'DELETE FROM punch_queue WHERE employeeId NOT IN (SELECT id FROM employees)'
  ).run();
}

export function listPeopleDeptEmployees(): Employee[] {
  return db
    .prepare('SELECT * FROM employees ORDER BY displayName')
    .all() as Employee[];
}

export function setLastAction(
  employeeId: string,
  action: 'IN' | 'OUT',
  ts: string
): void {
  db.prepare(
    `
    INSERT INTO punch_state (employeeId, lastAction, lastTs)
    VALUES (?, ?, ?)
    ON CONFLICT(employeeId) DO UPDATE SET
      lastAction = excluded.lastAction,
      lastTs = excluded.lastTs
  `
  ).run(employeeId, action, ts);
}

export function getLastAction(employeeId: string): PunchState | undefined {
  return db
    .prepare('SELECT * FROM punch_state WHERE employeeId = ?')
    .get(employeeId) as PunchState | undefined;
}
