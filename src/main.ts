import {
  App,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  TFile,
  TFolder
} from "obsidian";

interface NutritionSettings {
  targetCalories: number;
  targetProtein: number;
}

const DEFAULT_SETTINGS: NutritionSettings = {
  targetCalories: 2500
  , targetProtein: 150
};

export default class NutritionTracker extends Plugin {
  settings: NutritionSettings;

  async onload() {
    await this.loadSettings();

    this.addCommand({
      id: "process-food-logs",
      name: "Process New Food Logs",
      callback: () => this.processAllNewEntries()
    });

    this.addRibbonIcon("utensils", "Process Food Logs", () => {
      this.processAllNewEntries();
    });

    this.addSettingTab(new NutritionSettingTab(this.app, this));
  }

  async loadSettings() {
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  // ===============================
  // DATABASE
  // ===============================

  async getFoodDatabase(): Promise<Array<{ food: string; calories: number; protein: number; carbs: number; fat: number; noteName: string; path?: string }>> {
    // Support both Food/Database and top-level Database folders
    const candidateDbPaths = ["Food/Database", "Database"];
    let folder: TFolder | null = null;
    for (const p of candidateDbPaths) {
      const f = this.app.vault.getAbstractFileByPath(p);
      if (f instanceof TFolder) {
        folder = f;
        break;
      }
    }

    // accumulator for DB entries (used for base file parsing and folder parsing)
    const db: Array<{ food: string; calories: number; protein: number; carbs: number; fat: number; noteName: string; path?: string }> = [];

    // If there's a Database.base file at vault root or under Food/, try parsing it first
    const candidateBaseFiles = ["Database.base", "Food/Database.base"];
    for (const bp of candidateBaseFiles) {
      const bf = this.app.vault.getAbstractFileByPath(bp);
      if (bf instanceof TFile) {
        try {
          const txt = await this.app.vault.read(bf);
          console.log(`[NutritionTracker] Parsing base DB file: ${bf.path}`);

          // Try JSON first
          try {
            const parsed = JSON.parse(txt);
            if (Array.isArray(parsed)) {
              for (const item of parsed) {
                const food = String(item.food ?? item.name ?? item.Note ?? "");
                const calories = Number(item.calories ?? item.cal ?? 0) || 0;
                const protein = Number(item.protein ?? item.Protein ?? 0) || 0;
                const carbs = Number(item.carbs ?? item.carbohydrates ?? 0) || 0;
                const fat = Number(item.fat ?? 0) || 0;
                db.push({ food, calories, protein, carbs, fat, noteName: food, path: bf.path });
              }
              console.log(`[NutritionTracker] Loaded ${db.length} items from ${bf.path}`);
              return db;
            }
          } catch (e) {
            // not JSON, continue to line-based parsing
          }

          const lines = txt.split(/\r?\n/);
          for (const line of lines) {
            const parts = line.split('|').map((p) => p.trim()).filter(Boolean);
            if (parts.length >= 4) {
              const food = parts[0];
              const calories = Number(parts[1]) || 0;
              const protein = Number(parts[2]) || 0;
              const carbs = Number(parts[3]) || 0;
              const fat = Number(parts[4]) || 0;
              db.push({ food: String(food), calories, protein, carbs, fat, noteName: String(food), path: bf.path });
            }
          }

          if (db.length) {
            console.log(`[NutritionTracker] Loaded ${db.length} items from ${bf.path}`);
            return db;
          }
        } catch (e) {
          console.warn(`[NutritionTracker] Failed to parse base DB file ${bp}:`, e);
        }
      }
    }

    if (!folder) return db;

    const files = folder.children.filter((f): f is TFile => f instanceof TFile);

    for (const file of files) {
      try {
        const fm = this.app.metadataCache.getFileCache(file)?.frontmatter;

        if (fm) {
          // Normalize frontmatter keys to lowercase so 'Protein' or 'protein' are treated the same
          const normalized: Record<string, any> = {};
          for (const k of Object.keys(fm)) {
            normalized[k.toLowerCase()] = fm[k];
          }

          if (normalized.calories !== undefined || normalized.protein !== undefined || normalized.carbs !== undefined || normalized.fat !== undefined || normalized.cal !== undefined || normalized.carbohydrates !== undefined) {
            const foodName = normalized.name || normalized.food || file.name.replace(/\.md$/i, "");
            const calories = Number(normalized.calories ?? normalized.cal ?? 0) || 0;
            const protein = Number(normalized.protein ?? 0) || 0;
            const carbs = Number(normalized.carbs ?? normalized.carbohydrates ?? 0) || 0;
            const fat = Number(normalized.fat ?? 0) || 0;

            db.push({ food: String(foodName), calories, protein, carbs, fat, noteName: file.name.replace(/\.md$/i, ""), path: file.path });
            continue;
          }
        }

        // Fallback: parse file body for a pipe-separated row like "Food | 100 | 5 | 10 | 1"
        const content = await this.app.vault.read(file);
        const lines = content.split(/\r?\n/);

        // First: parse inline property lines like `Protein:: 31` or `Protein: 31` or `Protein:: 1.5` (case-insensitive, supports decimals)
        const inline: Record<string, number> = {};
        for (const line of lines) {
          const m = line.match(/^\s*(Protein|Carbs|Fat|Calories|Cal)\s*:{1,2}\s*([0-9]+(\.[0-9]+)?)\s*$/i);
          if (m && m[1] && m[2]) {
            const key = m[1].toLowerCase();
            inline[key] = Number(m[2]);
          }
        }

        if (Object.keys(inline).length) {
          const foodName = file.name.replace(/\.md$/i, "");
          const calories = Number(inline.calories ?? inline.cal ?? 0) || 0;
          const protein = Number(inline.protein ?? 0) || 0;
          const carbs = Number(inline.carbs ?? 0) || 0;
          const fat = Number(inline.fat ?? 0) || 0;
          db.push({ food: String(foodName), calories, protein, carbs, fat, noteName: foodName, path: file.path });
          continue;
        }

        // Fallback: parse pipe-separated row like "Food | 100 | 5 | 10 | 1"
        for (const line of lines) {
          const cleaned = line.replace(/^-+\s*/, '').trim();
          if (!cleaned) continue;

          const parts = cleaned.split('|').map((p) => p.trim()).filter(Boolean);
          if (parts.length >= 5) {
            const food = parts[0] ?? file.name.replace(/\.md$/i, "");
            const calories = Number(parts[1]) || 0;
            const protein = Number(parts[2]) || 0;
            const carbs = Number(parts[3]) || 0;
            const fat = Number(parts[4]) || 0;

            db.push({ food: String(food), calories, protein, carbs, fat, noteName: file.name.replace(/\.md$/i, ""), path: file.path });
            break;
          }
        }
      } catch (e) {
        // ignore individual file errors and continue building the DB
        // (could add logging/Notice if desired)
        continue;
      }
    }

    console.log(`[NutritionTracker] Loaded food database with ${db.length} items from ${folder.path}`);
    return db;
  }


  // ===============================
  // ENTRY SCANNING
  // ===============================

  async getUnprocessedEntries() {
    // Try common folder locations to be more flexible for different vault layouts
    const candidatePaths = ["Food/Entries", "Entries"];
    let folder: TFolder | null = null;

    for (const p of candidatePaths) {
      const f = this.app.vault.getAbstractFileByPath(p);
      if (f instanceof TFolder) {
        folder = f;
        break;
      }
    }

    if (!folder) return [];

    console.log(`[NutritionTracker] Scanning folder for entries: ${folder.path}`);

    const files = folder.children.filter((file): file is TFile => file instanceof TFile);

    const unprocessed: Array<{ file: TFile; content: string; metadata: any }> = [];

    for (const file of files) {
      let metadata = this.app.metadataCache.getFileCache(file)?.frontmatter;

      const frontmatterMatches = (fm: any) => {
        return (
          fm?.type === "food-log" ||
          fm?.status === "input" ||
          fm?.input === true ||
          fm?.input === "input" ||
          (fm?.items && fm.items.length) ||
          fm?.meal
        );
      };

      if (frontmatterMatches(metadata)) {
        const content = await this.app.vault.read(file);
        console.log(`[NutritionTracker] Unprocessed entry (frontmatter) detected: ${file.path}`);
        unprocessed.push({ file, content, metadata });
        continue;
      }

      // If metadataCache didn't have frontmatter, try to parse YAML frontmatter directly
      try {
        const content = await this.app.vault.read(file);

        const fmMatch = content.match(/^---\s*\n([\s\S]*?)\n---/);
        if (fmMatch) {
          const fmText = fmMatch[1] ?? "";
          if (/\b(type:\s*food-log|status:\s*input|input:\s*(true|"?input"?)|items:|meal:)/i.test(fmText)) {
            console.log(`[NutritionTracker] Unprocessed entry (yaml frontmatter) detected: ${file.path}`);
            metadata = metadata ?? {};
            unprocessed.push({ file, content, metadata });
            continue;
          }
        }

        // Final fallback: detect simple meal list lines in body
        if (content.split(/\r?\n/).some((l) => l.trim().startsWith("- "))) {
          console.log(`[NutritionTracker] Unprocessed entry (body list) detected: ${file.path}`);
          unprocessed.push({ file, content, metadata });
        }
      } catch (e) {
        console.error(`[NutritionTracker] Error reading ${file.path}:`, e);
        // ignore read errors per-file
        continue;
      }
    }

    console.log(`[NutritionTracker] Found ${unprocessed.length} unprocessed entries`);
    return unprocessed;
  }

  // ===============================
  // MEAL PARSING
  // ===============================

  parseMeals(content: string): Array<{ food: string; amount: number }> {
    const lines = content.split("\n");
    const meals: Array<{ food: string; amount: number }> = [];

    for (const line of lines) {
      if (line.startsWith("- ")) {
        const cleaned = line.replace("- ", "");
        const parts = cleaned.split("|").map((v) => v.trim());

        if (parts.length < 2) continue;

        const food = parts[0] ?? "";
        const amount = Number(parts[1] ?? 0);

        meals.push({
          food,
          amount
        });
      }
    }

    return meals;
  }

  // ===============================
  // CALCULATION
  // ===============================

  calculateTotals(meals: Array<{ food: string; amount: number }>, database: Array<{ food: string; calories: number; protein: number; carbs: number; fat: number }>) {
    let totals = {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0
    };

    // Fuzzy-match helper (exact match first, then substring)
    const findFoodInDB = (mealName: string) => {
      const lower = mealName.toLowerCase();
      let match = database.find((f) => f.food.toLowerCase() === lower);
      if (match) return match;
      match = database.find((f) => {
        const fLower = f.food.toLowerCase();
        return fLower.includes(lower) || lower.includes(fLower);
      });
      return match || null;
    };

    for (const meal of meals) {
      const foodData = findFoodInDB(meal.food);

      if (!foodData) continue;

      const factor = meal.amount / 100;

      // If calories are not provided in the DB, compute from macros (protein/carbs=4 kcal/g, fat=9 kcal/g)
      const baseCalories = (foodData.calories && Number(foodData.calories)) ||
        Math.round((Number(foodData.protein ?? 0) * 4) + (Number(foodData.carbs ?? 0) * 4) + (Number(foodData.fat ?? 0) * 9));

      totals.calories += baseCalories * factor;
      totals.protein += (Number(foodData.protein ?? 0)) * factor;
      totals.carbs += (Number(foodData.carbs ?? 0)) * factor;
      totals.fat += (Number(foodData.fat ?? 0)) * factor;
    }

    return totals;
  }

  // ===============================
  // REPORT CREATION
  // ===============================

  async createReport(date: string, totals: { calories: number; protein: number; carbs: number; fat: number }, itemLines: string[] = [], reportName?: string) {
    const now = new Date();
    const timestamp = now.toISOString();
    const timeOnly = now.toTimeString().split(' ')[0];
    const difference = totals.calories - this.settings.targetCalories;
    const proteinDifference = totals.protein - this.settings.targetProtein;

    // Sanitize date to use as filename. If it contains invalid path chars or template tags,
    // fall back to today's date (YYYY-MM-DD) to avoid filesystem errors.
    let safeDate = String(date ?? "");
    const invalidPattern = /[\*"\\\/<>:|?]|<%.*%>/;
    if (!safeDate || invalidPattern.test(safeDate)) {
      const fallback = now.toISOString().slice(0, 10);
      console.warn(`[NutritionTracker] Invalid report date '${date}', using fallback date '${fallback}' for filename.`);
      new Notice(`Invalid date in entry; using ${fallback} for report filename.`);
      safeDate = fallback;
    }

    // Calculate remaining calories and protein for pie charts
    const remainingCalories = Math.max(0, this.settings.targetCalories - totals.calories);
    const remainingProtein = Math.max(0, this.settings.targetProtein - totals.protein);
    const consumedCalories = Math.min(totals.calories, this.settings.targetCalories);
    const consumedProtein = Math.min(totals.protein, this.settings.targetProtein);

    // Generate Mermaid pie charts
    const calorieChart = `\`\`\`mermaid
pie title Calorie Goal
    "Consumed (${consumedCalories.toFixed(0)} kcal)" : ${consumedCalories}
    "Remaining (${remainingCalories.toFixed(0)} kcal)" : ${remainingCalories}
\`\`\``;

    const proteinChart = `\`\`\`mermaid
pie title Protein Goal
    "Consumed (${consumedProtein.toFixed(0)}g)" : ${consumedProtein}
    "Remaining (${remainingProtein.toFixed(0)}g)" : ${remainingProtein}
\`\`\``;

    const reportContent = `---
  type: nutrition-report
  date: ${safeDate}
  created_at: ${timestamp}
  created_time: ${timeOnly}
  calories: ${totals.calories.toFixed(0)}
  protein: ${totals.protein.toFixed(0)}
  carbs: ${totals.carbs.toFixed(0)}
  fat: ${totals.fat.toFixed(0)}
  target_calories: ${this.settings.targetCalories}
  target_protein: ${this.settings.targetProtein}
  difference_calories: ${difference.toFixed(0)}
  difference_protein: ${proteinDifference.toFixed(0)}
  ---

  # Nutrition Summary

  Calories: ${totals.calories.toFixed(0)}
  Protein: ${totals.protein.toFixed(0)}g  
  Carbs: ${totals.carbs.toFixed(0)}g  
  Fat: ${totals.fat.toFixed(0)}g  

  Calorie Target: ${this.settings.targetCalories}  
  Calorie Difference: ${difference.toFixed(0)}

  Protein Target: ${this.settings.targetProtein}g  
  Protein Difference: ${proteinDifference.toFixed(0)}g

  ## Goals Progress

  ${calorieChart}

  ${proteinChart}

  ## Items

  ${itemLines.join("\n")}
  `;

    const reportPath = `Food/Reports/${date}.md`;
    // Prefer Food/Reports but fall back to top-level Reports if present
    const candidateReportPaths: string[] = ["Food/Reports", "Reports"];
    let reportFolderPath: string = candidateReportPaths[0] ?? "Food/Reports";
    // If top-level Reports exists, prefer it so users with top-level layout don't need to move folders
    const topExists = this.app.vault.getAbstractFileByPath(candidateReportPaths[1] as string);
    if (topExists instanceof TFolder) reportFolderPath = candidateReportPaths[1] as string;

    try {
      await this.ensureFolderExists(reportFolderPath as string);

      // If a reportName is provided, use it (entry filename) + " - report.md", otherwise fall back to date-based filename
      let filename: string;
      if (reportName) {
        // strip extension and sanitize
        const base = String(reportName).replace(/\.md$/i, "").replace(/[\*"\\\/<>:|?]/g, "-").trim();
        filename = `${base} - report.md`;
      } else {
        filename = `${safeDate}.md`;
      }

      const finalReportPath = (reportFolderPath as string) + "/" + filename;
      const existing = this.app.vault.getAbstractFileByPath(finalReportPath);
      if (existing instanceof TFile) {
        await this.app.vault.modify(existing, reportContent);
      } else {
        await this.app.vault.create(finalReportPath, reportContent);
      }
    } catch (e: any) {
      console.error(`[NutritionTracker] Failed to write report:`, e);
      new Notice(`Failed to create report: ${e?.message ?? String(e)}`);
    }
  }

  // Ensure nested folders exist (creates each segment if missing)
  async ensureFolderExists(folderPath: string) {
    const parts = folderPath.split("/").filter(Boolean);
    let cur = "";
    for (const part of parts) {
      cur = cur ? `${cur}/${part}` : part;
      const f = this.app.vault.getAbstractFileByPath(cur);
      if (!(f instanceof TFolder)) {
        try {
          await this.app.vault.createFolder(cur);
          console.log(`[NutritionTracker] Created folder: ${cur}`);
        } catch (e) {
          // If creation fails because parent missing, continue loop will try to create parent next
          console.warn(`[NutritionTracker] ensureFolderExists: could not create ${cur}:`, e);
        }
      }
    }
  }

  // ===============================
  // MARK AS PROCESSED
  // ===============================

  async markAsProcessed(file: TFile) {
    await this.app.fileManager.processFrontMatter(
      file,
      (frontmatter) => {
        frontmatter.status = "processed";
        frontmatter.processed_at = new Date().toISOString();
      }
    );
  }

  // ===============================
  // MAIN PROCESSOR
  // ===============================

  async processAllNewEntries() {
    console.log('[NutritionTracker] processAllNewEntries started');
    new Notice('Processing new food logs...');

    const database = await this.getFoodDatabase();
    console.log(`[NutritionTracker] Database contains ${database.length} items`);

    const entries = await this.getUnprocessedEntries();
    if (entries.length === 0) {
      console.log('[NutritionTracker] No new food logs found');
      new Notice('No new food logs found.');
      return;
    }

    for (const entry of entries) {
      try {
        console.log(`[NutritionTracker] Processing entry: ${entry.file.path}`);

        // If metadata contains `items`, use those as foods (default 100g each)
        let meals = this.parseMeals(entry.content);
        if (!meals.length && entry.metadata?.items && Array.isArray(entry.metadata.items)) {
          meals = entry.metadata.items.map((it: any) => {
            let name = String(it);
            // strip surrounding quotes
            name = name.replace(/^['\"]|['\"]$/g, "");
            // if it's a wiki link like [[Chicken Breast|alias]] or [[Chicken Breast]], extract target before pipe
            const linkMatch = name.match(/\[\[([^\]]+)\]\]/);
            if (linkMatch && linkMatch[1]) {
              const inside = linkMatch[1] ?? "";
              const parts = (inside || "").split("|");
              name = (parts[0] ?? "").trim();
            }
            // also remove any stray brackets
            name = name.replace(/^\[|\]$/g, "").trim();

            // detect inline amount if provided like 'Bread | 50' or '[[Bread]] | 50' or 'Bread | 1.5' (supports decimals)
            const amountMatch = String(it).match(/\|\s*([0-9]+(\.[0-9]+)?)/);
            const amount = amountMatch ? Number(amountMatch[1]) : 100;
            return { food: name, amount };
          });
        }

        console.log('[NutritionTracker] Parsed meals (pre-group):', meals);

        // Group duplicate items (case-insensitive) summing amounts
        const grouped = new Map<string, { food: string; amount: number }>();
        for (const m of meals) {
          const key = m.food.toLowerCase();
          if (grouped.has(key)) {
            grouped.get(key)!.amount += m.amount;
          } else {
            grouped.set(key, { food: m.food, amount: m.amount });
          }
        }

        const groupedMeals = Array.from(grouped.values());
        console.log('[NutritionTracker] Grouped meals:', groupedMeals);

        // Helper: fuzzy-match food name (exact match first, then substring)
        const findFoodInDB = (mealName: string) => {
          const lower = mealName.toLowerCase();
          // exact match first
          let match = database.find((f) => f.food.toLowerCase() === lower);
          if (match) return match;
          // substring match: pick the first DB entry that contains the meal name or vice versa
          match = database.find((f) => {
            const fLower = f.food.toLowerCase();
            return fLower.includes(lower) || lower.includes(fLower);
          });
          return match || null;
        };

        // Build itemized lines and compute totals from grouped meals
        const itemLines: string[] = [];
        for (const meal of groupedMeals) {
          const foodData = findFoodInDB(meal.food);
          const factor = meal.amount / 100;
          if (foodData) {
            const baseCalories = (foodData.calories && Number(foodData.calories)) ||
              Math.round((Number(foodData.protein ?? 0) * 4) + (Number(foodData.carbs ?? 0) * 4) + (Number(foodData.fat ?? 0) * 9));
            const itemCalories = baseCalories * factor;
            const itemProtein = (Number(foodData.protein ?? 0)) * factor;
            const itemCarbs = (Number(foodData.carbs ?? 0)) * factor;
            const itemFat = (Number(foodData.fat ?? 0)) * factor;
            const noteLink = `[[${foodData.noteName}]]`;
            itemLines.push(`- ${noteLink} — ${itemCalories.toFixed(0)} kcal (${itemProtein.toFixed(1)}g P / ${itemCarbs.toFixed(1)}g C / ${itemFat.toFixed(1)}g F)`);
          } else {
            itemLines.push(`- ${meal.food} — (no DB entry)`);
          }
        }

        const totals = this.calculateTotals(groupedMeals, database);
        console.log('[NutritionTracker] Calculated totals:', totals);

        const date = entry.metadata?.date;
        if (!date) {
          console.warn(`[NutritionTracker] Entry ${entry.file.path} has no date in metadata; skipping`);
          continue;
        }

        await this.createReport(date, totals, itemLines, entry.file.name);
        console.log(`[NutritionTracker] Created report for ${date}`);

        await this.markAsProcessed(entry.file);
        console.log(`[NutritionTracker] Marked processed: ${entry.file.path}`);
      } catch (e) {
        console.error(`[NutritionTracker] Error processing ${entry.file.path}:`, e);
        // continue with next entry
        continue;
      }
    }

    new Notice('All new food logs processed.');
    console.log('[NutritionTracker] processAllNewEntries finished');
  }
}

// ===============================
// SETTINGS TAB
// ===============================

class NutritionSettingTab extends PluginSettingTab {
  plugin: NutritionTracker;

  constructor(app: App, plugin: NutritionTracker) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Target Calories")
      .setDesc("Daily calorie goal")
      .addText((text) =>
        text
          .setPlaceholder("2500")
          .setValue(String(this.plugin.settings.targetCalories))
          .onChange(async (value) => {
            this.plugin.settings.targetCalories = Number(value);
            await this.plugin.saveSettings();
          })
      );

    new Setting(containerEl)
      .setName("Target Protein (g)")
      .setDesc("Daily protein goal in grams")
      .addText((text) =>
        text
          .setPlaceholder("150")
          .setValue(String(this.plugin.settings.targetProtein))
          .onChange(async (value) => {
            this.plugin.settings.targetProtein = Number(value);
            await this.plugin.saveSettings();
          })
      );
  }
}