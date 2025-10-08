import { getPendingPunches, deletePunch } from "./queue.js";
import { setLastAction } from "./db.js";
import { sendPunchToHibob } from "./hibob.js";
import type { PunchQueue } from "./db.js";

export async function flushOnce(): Promise<void> {
  const punches = getPendingPunches() as PunchQueue[];

  if (punches.length === 0) {
    return;
  }

  console.log(`🚀 Flushing ${punches.length} punch(es)...`);

  for (const punch of punches) {
    try {
      await sendPunchToHibob(punch.employeeId, punch.action, punch.ts);
      setLastAction(punch.employeeId, punch.action, punch.ts);
      deletePunch(punch.id);
      console.log(
        `✅ Flushed ${punch.action} for employee ${punch.employeeId}`
      );
    } catch (error) {
      console.error(
        `❌ Failed to flush punch ${punch.id} for ${punch.employeeId}:`,
        error
      );
      // Keep the punch in queue for retry on next flush
    }
  }
}
