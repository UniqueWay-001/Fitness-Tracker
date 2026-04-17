import FitnessTrackerPlugin from "../main";
import { NutritionTracker } from "../trackers/nutrition";
import { ExerciseTracker } from "../trackers/exercise";
import { SleepTracker } from "../trackers/sleep";
import { TrainingLoadTracker } from "../trackers/training-load";
import { FileProcessor } from "../processors/fileProcessor";
import { DailyLogWriter } from "../utils/dailyLogWriter";
import { Notice } from "obsidian";
import {
  FoodInputModal,
  ExerciseInputModal,
  SleepInputModal,
  TrainingLoadInputModal,
} from "../ui/modals";

export function registerCommands(plugin: FitnessTrackerPlugin): void {
  const nutritionTracker = new NutritionTracker(plugin);
  const exerciseTracker = new ExerciseTracker(plugin);
  const sleepTracker = new SleepTracker(plugin);
  const trainingLoadTracker = new TrainingLoadTracker(plugin);
  const fileProcessor = new FileProcessor(plugin.app, plugin);
  const dailyLogWriter = new DailyLogWriter(plugin.app, plugin);

  // Nutrition commands
  plugin.addCommand({
    id: "add-food",
    name: "Add food",
    callback: () => {
      new FoodInputModal(plugin.app, async (food, servings) => {
        const result = await nutritionTracker.addFood(food, servings);
        if (result) {
          console.log(`Added ${food}: ${result.calories} cal`);
          new Notice(`Added ${food} (${result.calories} cal)`);
          await dailyLogWriter.logDailyEntry();
        } else {
          new Notice(`Food "${food}" not found in database`);
        }
      }).open();
    },
  });

  // Exercise commands
  plugin.addCommand({
    id: "add-exercise",
    name: "Log exercise",
    callback: () => {
      new ExerciseInputModal(plugin.app, async (exercise, options) => {
        const result = await exerciseTracker.addExercise(exercise, options);
        if (result) {
          console.log(`Logged: ${exercise}`);
          new Notice(`Logged: ${exercise}`);
          await dailyLogWriter.logDailyEntry();
        } else {
          new Notice(`Exercise "${exercise}" not found in database`);
        }
      }).open();
    },
  });

  // Sleep commands
  plugin.addCommand({
    id: "log-sleep",
    name: "Log sleep",
    callback: () => {
      new SleepInputModal(plugin.app, async (duration, quality, appleScore) => {
        const result = await sleepTracker.logSleep(duration, quality, appleScore);
        console.log(`Logged sleep: ${duration}h, Quality: ${quality}/10`);
        new Notice(`Logged sleep: ${duration}h, Quality: ${quality}/10`);
        await dailyLogWriter.logDailyEntry();
      }).open();
    },
  });

  // Training load commands
  plugin.addCommand({
    id: "log-training-load",
    name: "Log training load",
    callback: () => {
      new TrainingLoadInputModal(plugin.app, async (load) => {
        const result = await trainingLoadTracker.logTrainingLoad(load);
        console.log(`Logged training load: ${load}`);
        new Notice(`Logged training load: ${load}`);
        await dailyLogWriter.logDailyEntry();
      }).open();
    },
  });

  // File processing
  plugin.addCommand({
    id: "process-files",
    name: "Process unprocessed files",
    callback: async () => {
      console.log("Processing unprocessed files...");
      new Notice("Processing unprocessed files...");
      await fileProcessor.processUnprocessedFiles();
      console.log("File processing complete");
      new Notice("File processing complete");
    },
  });

  // Clear logs
  plugin.addCommand({
    id: "clear-all-logs",
    name: "Clear all logs",
    callback: async () => {
      if (confirm("Are you sure you want to clear all fitness logs? This cannot be undone.")) {
        plugin.settings.nutritionLog = [];
        plugin.settings.exerciseLog = [];
        plugin.settings.sleepLog = [];
        plugin.settings.trainingLoadLog = [];
        await plugin.saveData(plugin.settings);
        new Notice("All logs cleared");
      }
    },
  });
}

