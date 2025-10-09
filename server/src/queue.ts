import { db, getLastAction, setLastAction } from './db.js';

export function queuePunch(
  employeeId: string,
  source: string
): { action: 'IN' | 'OUT'; ts: string } {
  const lastState = getLastAction(employeeId);
  const action: 'IN' | 'OUT' = lastState?.lastAction === 'IN' ? 'OUT' : 'IN';
  const ts = new Date().toISOString();

  db.prepare(
    'INSERT INTO punch_queue (employeeId, action, ts, source) VALUES (?, ?, ?, ?)'
  ).run(employeeId, action, ts, source);

  // Update state immediately for instant UI feedback
  setLastAction(employeeId, action, ts);

  return { action, ts };
}

export function getPendingPunches() {
  return db.prepare('SELECT * FROM punch_queue ORDER BY ts ASC').all();
}

export function deletePunch(id: number): void {
  db.prepare('DELETE FROM punch_queue WHERE id = ?').run(id);
}
