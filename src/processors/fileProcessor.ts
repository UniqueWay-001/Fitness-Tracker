import { App, TFile, TFolder, normalizePath } from "obsidian";
import FitnessTrackerPlugin from "../main";
import { ProcessedFile } from "../types";

export class FileProcessor {
  constructor(private app: App, private plugin: FitnessTrackerPlugin) {}

  async processUnprocessedFiles(): Promise<void> {
    const { vault } = this.app;
    const unprocessedPath = normalizePath(this.plugin.settings.unprocessedFolder);

    try {
      // Clear all existing logs before processing
      this.plugin.settings.nutritionLog = [];
      this.plugin.settings.exerciseLog = [];
      this.plugin.settings.sleepLog = [];
      this.plugin.settings.trainingLoadLog = [];

      const folder = vault.getAbstractFileByPath(unprocessedPath);
      if (!folder) {
        console.log("Unprocessed folder not found");
        return;
      }

      if (folder instanceof TFile) {
        console.error("Unprocessed path is not a folder");
        return;
      }

      if (!(folder instanceof TFolder)) {
        console.error("Unprocessed path is not a folder");
        return;
      }

      // Iterate through files in unprocessed folder
      for (const file of folder.children) {
        if (file instanceof TFile && (file.name.endsWith(".md") || file.name.endsWith(".json"))) {
          const content = await vault.read(file as TFile);
          let data: any;

          if (file.name.endsWith(".json")) {
            data = JSON.parse(content);
          } else {
            // Parse markdown with YAML frontmatter
            data = this.parseMarkdownImport(content);
          }

          if (data && data.entries) {
            // Process based on file type
            await this.processFileByType(file.name, data);

            // Move to processed folder
            await this.moveToProcessed(file as TFile);
          }
        }
      }
    } catch (error) {
      console.error("Error processing files:", error);
    }
  }

  private parseMarkdownImport(content: string): any {
    // Extract YAML frontmatter
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
    if (!frontmatterMatch || !frontmatterMatch[1]) return null;

    const frontmatterText = frontmatterMatch[1];
    const data: any = {};

    // Simple YAML parser for our use case
    const lines = frontmatterText.split("\n");
    let currentArray: any[] | null = null;

    for (const line of lines) {
      const trimmed = line.trim();

      if (trimmed.startsWith("type:")) {
        data.type = trimmed.substring(5).trim().replace(/^["']|["']$/g, "");
      } else if (trimmed.startsWith("entries:")) {
        currentArray = [];
        data.entries = currentArray;
      } else if (trimmed.startsWith("- ") && currentArray !== null) {
        // Start of new array item
        const obj: any = {};
        const keyValue = trimmed.substring(2);
        const parts = keyValue.split(":");
        if (parts.length >= 2) {
          const key = (parts[0] || "").trim();
          const value = parts.slice(1).join(":").trim();
          if (key && value) {
            obj[key] = this.parseValue(value);
          }
        }
        currentArray.push(obj);
      } else if (trimmed.includes(":") && currentArray && currentArray.length > 0) {
        // Property of current array item
        const parts = trimmed.split(":");
        if (parts.length >= 2) {
          const key = (parts[0] || "").trim();
          const value = parts.slice(1).join(":").trim();
          if (key && currentArray.length > 0) {
            currentArray[currentArray.length - 1][key] = this.parseValue(value);
          }
        }
      }
    }

    return data;
  }

  private parseValue(value: string): any {
    if (!value) return "";
    // Try to parse as number
    const num = parseFloat(value);
    if (!isNaN(num) && value !== "") {
      return num;
    }
    // Try to parse as boolean
    if (value === "true") return true;
    if (value === "false") return false;
    // Return as string (remove quotes if present)
    return value.replace(/^["']|["']$/g, "");
  }

  private async processFileByType(filename: string, data: any): Promise<void> {
    const type = this.detectFileType(filename);

    if (type === "nutrition") {
      this.plugin.settings.nutritionLog.push(...data.entries);
    } else if (type === "sleep") {
      this.plugin.settings.sleepLog.push(...data.entries);
    } else if (type === "exercise") {
      this.plugin.settings.exerciseLog.push(...data.entries);
    } else if (type === "training-load") {
      this.plugin.settings.trainingLoadLog.push(...data.entries);
    }

    const processedFile: ProcessedFile = {
      filename,
      type: type as any,
      entries: data.entries,
      processedAt: new Date().toISOString(),
    };

    this.plugin.settings.processedFiles.push(processedFile);
    await this.plugin.saveData(this.plugin.settings);
  }

  private detectFileType(
    filename: string
  ): "nutrition" | "sleep" | "exercise" | "training-load" | "unknown" {
    if (filename.includes("nutrition")) return "nutrition";
    if (filename.includes("sleep")) return "sleep";
    if (filename.includes("exercise")) return "exercise";
    if (filename.includes("training-load")) return "training-load";
    return "unknown";
  }

  private async moveToProcessed(file: TFile): Promise<void> {
    const { vault } = this.app;
    const processedPath = normalizePath(
      `${this.plugin.settings.processedFolder}/${file.name}`
    );

    try {
      await vault.copy(file, processedPath);
      await vault.delete(file);
    } catch (error) {
      console.error("Error moving file to processed:", error);
    }
  }
}
