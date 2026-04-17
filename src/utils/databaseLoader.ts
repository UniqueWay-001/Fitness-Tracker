import { App, TFile, TFolder, normalizePath } from "obsidian";
import { NutritionDatabase, ExerciseDatabase } from "../types";
import FitnessTrackerPlugin from "../main";

export class DatabaseLoader {
  private nutritionDbCache: NutritionDatabase = {};
  private exerciseDbCache: ExerciseDatabase = {};

  constructor(private app: App, private plugin: FitnessTrackerPlugin) {}

  async getNutritionDatabase(): Promise<NutritionDatabase> {
    if (Object.keys(this.nutritionDbCache).length > 0) return this.nutritionDbCache;

    try {
      const path = normalizePath(this.plugin.settings.nutritionDatabasePath);
      const file = this.app.vault.getAbstractFileByPath(path);

      if (file && file instanceof TFolder) {
        throw new Error("Nutrition database path is not a file");
      }

      if (file instanceof TFile) {
        const content = await this.app.vault.read(file);
        this.nutritionDbCache = this.parseMarkdownDatabase(content, "nutrition");
        return this.nutritionDbCache;
      }

      // Create default if doesn't exist
      await this.createDefaultNutritionDatabase();
      return this.nutritionDbCache || {};
    } catch (error) {
      console.error("Error loading nutrition database:", error);
      return {};
    }
  }

  async getExerciseDatabase(): Promise<ExerciseDatabase> {
    if (Object.keys(this.exerciseDbCache).length > 0) return this.exerciseDbCache;

    try {
      const path = normalizePath(this.plugin.settings.exerciseDatabasePath);
      const file = this.app.vault.getAbstractFileByPath(path);

      if (file && file instanceof TFolder) {
        throw new Error("Exercise database path is not a file");
      }

      if (file instanceof TFile) {
        const content = await this.app.vault.read(file);
        this.exerciseDbCache = this.parseMarkdownDatabase(content, "exercise");
        return this.exerciseDbCache;
      }

      // Create default if doesn't exist
      await this.createDefaultExerciseDatabase();
      return this.exerciseDbCache || {};
    } catch (error) {
      console.error("Error loading exercise database:", error);
      return {};
    }
  }

  clearCache(): void {
    this.nutritionDbCache = {};
    this.exerciseDbCache = {};
  }

  private parseMarkdownDatabase(content: string, type: "nutrition" | "exercise"): any {
    const db: any = {};
    const lines = content.split("\n");
    let inListSection = false;

    for (const line of lines) {
      // Check if we're entering a list section
      if (line.includes("## Foods") || line.includes("## Exercises")) {
        inListSection = true;
        continue;
      }

      // Stop if we hit another heading
      if (inListSection && line.startsWith("#") && !line.startsWith("##")) {
        break;
      }

      // Parse list items (lines starting with "- ")
      if (inListSection && line.startsWith("- ")) {
        const parts = line.substring(2).split("|").map((p) => p.trim());

        if (parts.length >= 2) {
          const name = parts[0] || "";

          if (type === "nutrition" && parts.length >= 5) {
            // Nutrition: name | calories | protein | carbs | fat
            const part1 = parts[1] || "";
            const part2 = parts[2] || "";
            const part3 = parts[3] || "";
            const part4 = parts[4] || "";

            const calories = parseFloat(part1);
            const protein = parseFloat(part2);
            const carbs = parseFloat(part3);
            const fat = parseFloat(part4);

            if (!isNaN(calories) && !isNaN(protein) && !isNaN(carbs) && name) {
              db[name] = {
                calories,
                protein,
                carbs,
                fat: isNaN(fat) ? 0 : fat,
              };
            }
          } else if (type === "exercise" && name) {
            // Exercise: name | category | defaultWeight (optional)
            const category = parts[1] || "";
            const part3 = parts[2] || "";
            const defaultWeight = part3 ? parseFloat(part3) : undefined;

            db[name] = {
              category,
              defaultWeight: !isNaN(defaultWeight || 0) ? defaultWeight : undefined,
            };
          }
        }
      }
    }

    return db;
  }

  private async createDefaultNutritionDatabase(): Promise<void> {
    const content = `---
title: Nutrition Database
description: Food items with macronutrient information per serving
---

# Nutrition Database

Add foods below with their calorie and macro information per serving.

## Format

Each food is defined as:
\`\`\`
- Food Name | calories | protein | carbs | fat
\`\`\`

## Foods

- Greek Yogurt | 100 | 17 | 7 | 5
- Chicken Breast | 165 | 31 | 0 | 3.6
- Brown Rice | 111 | 2.6 | 23 | 0.9
- Egg | 78 | 6 | 0.6 | 5
- Salad | 15 | 1 | 3 | 0.1
- Salmon | 206 | 22 | 0 | 12.3
- Broccoli | 34 | 2.8 | 7 | 0.4
- Banana | 89 | 1.1 | 23 | 0.3
- Oats | 150 | 5 | 27 | 3
- Peanut Butter | 188 | 8 | 7 | 16
`;

    await this.ensureCreateFile(this.plugin.settings.nutritionDatabasePath, content);
    this.nutritionDbCache = this.parseMarkdownDatabase(content, "nutrition");
  }

  private async createDefaultExerciseDatabase(): Promise<void> {
    const content = `---
title: Exercise Database
description: Exercises with categories and default weights
---

# Exercise Database

Add exercises below with their category and optional default weight.

## Format

Each exercise is defined as:
\`\`\`
- Exercise Name | category | defaultWeight (optional)
\`\`\`

## Exercises

- Bench Press | chest | 225
- Squats | legs | 315
- Deadlift | back | 405
- Pull-ups | back |
- Dips | chest |
- Rows | back | 225
- Overhead Press | shoulders | 135
- Leg Press | legs | 500
- Running | cardio |
- Swimming | cardio |
- Cycling | cardio |
- Planks | core |
- Curls | arms | 40
- Tricep Dips | arms |
`;

    await this.ensureCreateFile(this.plugin.settings.exerciseDatabasePath, content);
    this.exerciseDbCache = this.parseMarkdownDatabase(content, "exercise");
  }

  private async ensureCreateFile(filePath: string, content: string): Promise<void> {
    const normalizedPath = normalizePath(filePath);

    try {
      // Check if file already exists
      const existing = this.app.vault.getAbstractFileByPath(normalizedPath);
      if (existing) return;

      // Create parent folders if needed
      const parts = normalizedPath.split("/");
      const fileName = parts.pop() || "";
      const folderPath = parts.join("/");

      // Ensure folder exists
      let folder = this.app.vault.getAbstractFileByPath(folderPath);
      if (!folder) {
        folder = await this.app.vault.createFolder(folderPath);
      }

      // Create file
      await this.app.vault.create(normalizedPath, content);
    } catch (error) {
      console.error(`Error creating file at ${filePath}:`, error);
    }
  }
}
