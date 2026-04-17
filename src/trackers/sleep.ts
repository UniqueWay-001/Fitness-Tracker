import FitnessTrackerPlugin from "../main";
import { SleepEntry } from "../types";

export class SleepTracker {
  constructor(private plugin: FitnessTrackerPlugin) {}

  async logSleep(duration: number, quality: number, appleWatchScore?: number): Promise<SleepEntry> {
    const date = new Date().toISOString().split("T")[0] || new Date().toISOString();
    const entry: SleepEntry = {
      duration,
      quality,
      appleWatchScore,
      date,
    };

    this.plugin.settings.sleepLog.push(entry);
    await this.plugin.saveData(this.plugin.settings);

    return entry;
  }

  getSleep(date: string) {
    return this.plugin.settings.sleepLog.find((entry) => entry.date === date);
  }
}
