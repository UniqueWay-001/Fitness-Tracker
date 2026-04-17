import { NutritionEntry, ExerciseEntry, SleepEntry, TrainingLoad, ProcessedFile } from "./types";

export interface FitnessTrackerSettings {
  nutritionLog: NutritionEntry[];
  sleepLog: SleepEntry[];
  exerciseLog: ExerciseEntry[];
  trainingLoadLog: TrainingLoad[];
  processedFiles: ProcessedFile[];
  nutritionDatabasePath: string;
  exerciseDatabasePath: string;
  unprocessedFolder: string;
  processedFolder: string;
  databaseFolder: string;
}

export const DEFAULT_SETTINGS: FitnessTrackerSettings = {
  nutritionLog: [],
  sleepLog: [],
  exerciseLog: [],
  trainingLoadLog: [],
  processedFiles: [],
  nutritionDatabasePath: "fitness-tracker/databases/nutrition.md",
  exerciseDatabasePath: "fitness-tracker/databases/exercise.md",
  unprocessedFolder: "fitness-tracker/unprocessed",
  processedFolder: "fitness-tracker/processed",
  databaseFolder: "fitness-tracker/databases",
};
