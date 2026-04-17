import { App, TFile, normalizePath } from "obsidian";
import FitnessTrackerPlugin from "../main";
import { NutritionEntry, ExerciseEntry, SleepEntry, TrainingLoad } from "../types";

export class LogWriter {
  constructor(private app: App, private plugin: FitnessTrackerPlugin) {}

  async logNutrition(entry: NutritionEntry): Promise<void> {
    const logPath = "fitness-tracker/logs/nutrition-log.md";
    const content = this.formatNutritionEntry(entry);
    await this.appendToLog(logPath, content);
  }

  async logExercise(entry: ExerciseEntry): Promise<void> {
    const logPath = "fitness-tracker/logs/exercise-log.md";
    const content = this.formatExerciseEntry(entry);
    await this.appendToLog(logPath, content);
  }

  async logSleep(entry: SleepEntry): Promise<void> {
    const logPath = "fitness-tracker/logs/sleep-log.md";
    const content = this.formatSleepEntry(entry);
    await this.appendToLog(logPath, content);
  }

  async logTrainingLoad(entry: TrainingLoad): Promise<void> {
    const logPath = "fitness-tracker/logs/training-load-log.md";
    const content = this.formatTrainingLoadEntry(entry);
    await this.appendToLog(logPath, content);
  }

  private formatNutritionEntry(entry: NutritionEntry): string {
    return `### ${entry.date} - ${entry.food}
- Servings: ${entry.servings}
- Calories: ${entry.calories}
- Protein: ${entry.protein}g
- Carbs: ${entry.carbs}g
- Fat: ${entry.fat}g

`;
  }

  private formatExerciseEntry(entry: ExerciseEntry): string {
    let details = `### ${entry.date} - ${entry.exercise}\n`;
    if (entry.weight) details += `- Weight: ${entry.weight} lbs\n`;
    if (entry.reps) details += `- Reps: ${entry.reps}\n`;
    if (entry.sets) details += `- Sets: ${entry.sets}\n`;
    if (entry.duration) details += `- Duration: ${entry.duration} min\n`;
    details += "\n";
    return details;
  }

  private formatSleepEntry(entry: SleepEntry): string {
    let details = `### ${entry.date}
- Duration: ${entry.duration} hours
- Quality: ${entry.quality}/10
`;
    if (entry.appleWatchScore) details += `- Apple Watch Score: ${entry.appleWatchScore}\n`;
    details += "\n";
    return details;
  }

  private formatTrainingLoadEntry(entry: TrainingLoad): string {
    return `### ${entry.date}
- Load: ${entry.load}
- Source: ${entry.source}

`;
  }

  private async appendToLog(logPath: string, content: string): Promise<void> {
    const normalizedPath = normalizePath(logPath);

    try {
      let file = this.app.vault.getAbstractFileByPath(normalizedPath);

      // Create file if it doesn't exist
      if (!file) {
        await this.createLogFile(normalizedPath);
        file = this.app.vault.getAbstractFileByPath(normalizedPath);
      }

      if (file && !(file instanceof TFile)) {
        console.error(`Log path is not a file: ${logPath}`);
        return;
      }

      if (file instanceof TFile) {
        const currentContent = await this.app.vault.read(file);
        const newContent = currentContent + content;
        await this.app.vault.modify(file, newContent);
      }
    } catch (error) {
      console.error(`Error writing to log file ${logPath}:`, error);
    }
  }

  private async createLogFile(filePath: string): Promise<void> {
    try {
      const parts = filePath.split("/");
      const fileName = parts.pop() || "";
      const folderPath = parts.join("/");

      // Ensure folder exists
      let folder = this.app.vault.getAbstractFileByPath(folderPath);
      if (!folder) {
        folder = await this.app.vault.createFolder(folderPath);
      }

      // Determine header based on file type
      let header = "# Logs\n\n";
      if (filePath.includes("nutrition")) {
        header = `---
title: Nutrition Log
---

# Nutrition Log

`;
      } else if (filePath.includes("exercise")) {
        header = `---
title: Exercise Log
---

# Exercise Log

`;
      } else if (filePath.includes("sleep")) {
        header = `---
title: Sleep Log
---

# Sleep Log

`;
      } else if (filePath.includes("training-load")) {
        header = `---
title: Training Load Log
---

# Training Load Log

`;
      }

      await this.app.vault.create(filePath, header);
    } catch (error) {
      console.error(`Error creating log file at ${filePath}:`, error);
    }
  }
}
