import { App, TFile, normalizePath } from "obsidian";
import FitnessTrackerPlugin from "../main";
import { NutritionEntry, ExerciseEntry, SleepEntry, TrainingLoad } from "../types";
import { DatabaseLoader } from "./databaseLoader";

export class DailyLogWriter {
  private databaseLoader: DatabaseLoader;

  constructor(private app: App, private plugin: FitnessTrackerPlugin) {
    this.databaseLoader = new DatabaseLoader(this.app, this.plugin);
  }

  async logDailyEntry(): Promise<void> {
    const today = new Date().toISOString().split("T")[0] || new Date().toISOString();
    const logPath = normalizePath(`fitness-tracker/logs/${today}.md`);

    const nutritionEntries = this.plugin.settings.nutritionLog.filter((e) => e.date === today);
    const exerciseEntries = this.plugin.settings.exerciseLog.filter((e) => e.date === today);
    const sleepEntry = this.plugin.settings.sleepLog.find((e) => e.date === today);
    const trainingLoadEntry = this.plugin.settings.trainingLoadLog.find((e) => e.date === today);

    const content = await this.formatDailyLog(today, nutritionEntries, exerciseEntries, sleepEntry, trainingLoadEntry);
    await this.writeOrUpdateLog(logPath, content);
  }

  private async formatDailyLog(
    date: string,
    nutrition: NutritionEntry[],
    exercises: ExerciseEntry[],
    sleep: SleepEntry | undefined,
    trainingLoad: TrainingLoad | undefined
  ): Promise<string> {
    let content = `# ${date}\n\n`;

    // Nutrition section
    content += "## Nutrition:\n";
    if (nutrition.length > 0) {
      content += "### Foods\n";
      for (const entry of nutrition) {
        content += `- ${entry.food} (${entry.servings} servings)\n`;
      }

      // Calculate totals
      const totals = nutrition.reduce(
        (acc, entry) => ({
          calories: acc.calories + entry.calories,
          protein: acc.protein + entry.protein,
          carbs: acc.carbs + entry.carbs,
          fat: acc.fat + entry.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      );

      content += `\n**Total Calories:** ${totals.calories.toFixed(0)}\n`;
      content += `**Total Protein:** ${totals.protein.toFixed(1)}g\n`;
      content += `**Total Carbs:** ${totals.carbs.toFixed(1)}g\n`;
      content += `**Total Fats:** ${totals.fat.toFixed(1)}g\n`;
    } else {
      content += "No nutrition logged\n";
    }

    content += "\n---\n\n";

    // Exercise section
    content += "## Exercise:\n";
    if (exercises.length > 0) {
      const exerciseDb = await this.databaseLoader.getExerciseDatabase();
      const groupedByCategory = this.groupExercisesByCategory(exercises, exerciseDb);

      for (const [category, categoryExercises] of Object.entries(groupedByCategory)) {
        content += `### ${category}:\n`;
        for (const exercise of categoryExercises) {
          let details = `- ${exercise.exercise}`;
          if (exercise.weight) details += ` - ${exercise.weight} lbs`;
          if (exercise.reps) details += ` x ${exercise.reps}`;
          if (exercise.sets) details += ` (${exercise.sets} sets)`;
          if (exercise.duration) details += ` - ${exercise.duration} min`;
          content += details + "\n";
        }
      }
    } else {
      content += "No exercises logged\n";
    }

    content += "\n---\n\n";

    // Training Load section
    content += "## Training Load:\n";
    if (trainingLoad) {
      content += `Load: ${trainingLoad.load}\n`;
    } else {
      content += "No training load logged\n";
    }

    content += "\n---\n\n";

    // Sleep section
    content += "## Sleep:\n";
    if (sleep) {
      content += `**Score:** ${sleep.quality}/10\n`;
      content += `**Duration:** ${sleep.duration} hours\n`;
      if (sleep.appleWatchScore) {
        content += `**Apple Watch Score:** ${sleep.appleWatchScore}\n`;
      }
    } else {
      content += "No sleep logged\n";
    }

    return content;
  }

  private groupExercisesByCategory(
    exercises: ExerciseEntry[],
    exerciseDb: any
  ): Record<string, ExerciseEntry[]> {
    const grouped: Record<string, ExerciseEntry[]> = {};

    for (const exercise of exercises) {
      const dbEntry = exerciseDb[exercise.exercise];
      const category = dbEntry?.category || "Other";

      if (!grouped[category]) {
        grouped[category] = [];
      }
      grouped[category].push(exercise);
    }

    return grouped;
  }

  private async writeOrUpdateLog(logPath: string, content: string): Promise<void> {
    const normalizedPath = normalizePath(logPath);

    try {
      let file = this.app.vault.getAbstractFileByPath(normalizedPath);

      // Create file if it doesn't exist
      if (!file) {
        await this.createLogFile(normalizedPath, content);
      } else if (file instanceof TFile) {
        // Update existing file
        await this.app.vault.modify(file, content);
      }
    } catch (error) {
      console.error(`Error writing to daily log ${logPath}:`, error);
    }
  }

  private async createLogFile(filePath: string, initialContent: string): Promise<void> {
    try {
      const parts = filePath.split("/");
      const fileName = parts.pop() || "";
      const folderPath = parts.join("/");

      // Ensure folder exists
      let folder = this.app.vault.getAbstractFileByPath(folderPath);
      if (!folder) {
        folder = await this.app.vault.createFolder(folderPath);
      }

      await this.app.vault.create(filePath, initialContent);
    } catch (error) {
      console.error(`Error creating daily log file at ${filePath}:`, error);
    }
  }
}
