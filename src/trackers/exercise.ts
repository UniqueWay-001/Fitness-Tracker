import FitnessTrackerPlugin from "../main";
import { ExerciseEntry } from "../types";
import { DatabaseLoader } from "../utils/databaseLoader";

export class ExerciseTracker {
  private databaseLoader: DatabaseLoader;

  constructor(private plugin: FitnessTrackerPlugin) {
    this.databaseLoader = new DatabaseLoader(this.plugin.app, this.plugin);
  }

  async addExercise(
    exercise: string,
    options: { weight?: number; reps?: number; sets?: number; duration?: number }
  ): Promise<ExerciseEntry | null> {
    const exerciseDb = await this.databaseLoader.getExerciseDatabase();
    const dbEntry = exerciseDb[exercise];

    if (!dbEntry) {
      console.error(`Exercise "${exercise}" not found in database`);
      return null;
    }

    const date = new Date().toISOString().split("T")[0] || new Date().toISOString();
    const entry: ExerciseEntry = {
      exercise,
      weight: options.weight,
      reps: options.reps,
      sets: options.sets,
      duration: options.duration,
      date,
    };

    this.plugin.settings.exerciseLog.push(entry);
    await this.plugin.saveData(this.plugin.settings);

    return entry;
  }

  getDailyExercises(date: string) {
    return this.plugin.settings.exerciseLog.filter((entry) => entry.date === date);
  }
}
