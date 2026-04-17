export interface NutritionEntry {
  food: string;
  servings: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  date: string;
}

export interface ExerciseEntry {
  exercise: string;
  weight?: number;
  reps?: number;
  sets?: number;
  duration?: number;
  date: string;
}

export interface SleepEntry {
  duration: number;
  quality: number;
  appleWatchScore?: number;
  date: string;
}

export interface TrainingLoad {
  load: number;
  date: string;
  source: string; // e.g., "apple-watch"
}

export interface ProcessedFile {
  filename: string;
  type: "nutrition" | "sleep" | "exercise" | "training-load";
  entries: NutritionEntry | ExerciseEntry | SleepEntry | TrainingLoad;
  processedAt: string;
}

export interface NutritionDatabaseEntry {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface NutritionDatabase {
  [key: string]: NutritionDatabaseEntry;
}

export interface ExerciseDatabaseEntry {
  category: string;
  defaultWeight?: number;
}

export interface ExerciseDatabase {
  [key: string]: ExerciseDatabaseEntry;
}
