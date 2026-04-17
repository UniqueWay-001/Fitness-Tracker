import FitnessTrackerPlugin from "../main";
import { TrainingLoad } from "../types";

export class TrainingLoadTracker {
  constructor(private plugin: FitnessTrackerPlugin) {}

  async logTrainingLoad(load: number, source: string = "apple-watch"): Promise<TrainingLoad> {
    const date = new Date().toISOString().split("T")[0] || new Date().toISOString();
    const entry: TrainingLoad = {
      load,
      source,
      date,
    };

    this.plugin.settings.trainingLoadLog.push(entry);
    await this.plugin.saveData(this.plugin.settings);

    return entry;
  }

  getTrainingLoad(date: string) {
    return this.plugin.settings.trainingLoadLog.find((entry) => entry.date === date);
  }
}
