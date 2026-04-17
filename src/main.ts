import { Plugin } from "obsidian";
import { FitnessTrackerSettings, DEFAULT_SETTINGS } from "./settings";
import { registerCommands } from "./commands";

export default class FitnessTrackerPlugin extends Plugin {
  settings: FitnessTrackerSettings;

  async onload() {
    console.log("Loading Fitness Tracker plugin");
    
    // Load saved settings
    this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
    
    // Register all commands
    registerCommands(this);
  }

  onunload() {
    console.log("Unloading Fitness Tracker plugin");
  }
}
