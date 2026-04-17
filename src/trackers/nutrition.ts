import FitnessTrackerPlugin from "../main";
import { NutritionEntry } from "../types";
import { DatabaseLoader } from "../utils/databaseLoader";

export class NutritionTracker {
  private databaseLoader: DatabaseLoader;

  constructor(private plugin: FitnessTrackerPlugin) {
    this.databaseLoader = new DatabaseLoader(this.plugin.app, this.plugin);
  }

  async addFood(food: string, servings: number): Promise<NutritionEntry | null> {
    const nutritionDb = await this.databaseLoader.getNutritionDatabase();
    const dbEntry = nutritionDb[food];

    if (!dbEntry) {
      console.error(`Food "${food}" not found in database`);
      return null;
    }

    const date = new Date().toISOString().split("T")[0] || new Date().toISOString();
    const entry: NutritionEntry = {
      food,
      servings,
      calories: dbEntry.calories * servings,
      protein: dbEntry.protein * servings,
      carbs: dbEntry.carbs * servings,
      fat: dbEntry.fat * servings,
      date,
    };

    this.plugin.settings.nutritionLog.push(entry);
    await this.plugin.saveData(this.plugin.settings);

    return entry;
  }

  getDailyNutrition(date: string) {
    return this.plugin.settings.nutritionLog.filter((entry) => entry.date === date);
  }
}
