import { App, Modal, Setting } from "obsidian";

export class FoodInputModal extends Modal {
  food: string = "";
  servings: number = 1;
  onSubmit: (food: string, servings: number) => void;

  constructor(app: App, onSubmit: (food: string, servings: number) => void) {
    super(app);
    this.onSubmit = onSubmit;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: "Add Food" });

    new Setting(contentEl)
      .setName("Food name")
      .setDesc("Enter the food name from your database")
      .addText((text) =>
        text.onChange((value) => {
          this.food = value;
        })
      );

    new Setting(contentEl)
      .setName("Servings")
      .setDesc("Number of servings")
      .addText((text) =>
        text
          .setPlaceholder("1")
          .setValue("1")
          .onChange((value) => {
            this.servings = parseFloat(value) || 1;
          })
      );

    new Setting(contentEl).addButton((btn) =>
      btn
        .setButtonText("Submit")
        .setCta()
        .onClick(() => {
          if (!this.food) {
            alert("Please enter a food name");
            return;
          }
          this.onSubmit(this.food, this.servings);
          this.close();
        })
    );

    new Setting(contentEl).addButton((btn) =>
      btn.setButtonText("Cancel").onClick(() => this.close())
    );
  }

  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
}

export class ExerciseInputModal extends Modal {
  exercise: string = "";
  weight?: number;
  reps?: number;
  sets?: number;
  onSubmit: (exercise: string, options: { weight?: number; reps?: number; sets?: number }) => void;

  constructor(
    app: App,
    onSubmit: (exercise: string, options: { weight?: number; reps?: number; sets?: number }) => void
  ) {
    super(app);
    this.onSubmit = onSubmit;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: "Log Exercise" });

    new Setting(contentEl)
      .setName("Exercise name")
      .setDesc("Enter the exercise name from your database")
      .addText((text) =>
        text.onChange((value) => {
          this.exercise = value;
        })
      );

    new Setting(contentEl)
      .setName("Weight (lbs)")
      .setDesc("Optional: weight lifted")
      .addText((text) =>
        text
          .setPlaceholder("225")
          .onChange((value) => {
            this.weight = value ? parseFloat(value) : undefined;
          })
      );

    new Setting(contentEl)
      .setName("Reps")
      .setDesc("Optional: number of repetitions")
      .addText((text) =>
        text
          .setPlaceholder("10")
          .onChange((value) => {
            this.reps = value ? parseInt(value) : undefined;
          })
      );

    new Setting(contentEl)
      .setName("Sets")
      .setDesc("Optional: number of sets")
      .addText((text) =>
        text
          .setPlaceholder("3")
          .onChange((value) => {
            this.sets = value ? parseInt(value) : undefined;
          })
      );

    new Setting(contentEl).addButton((btn) =>
      btn
        .setButtonText("Submit")
        .setCta()
        .onClick(() => {
          if (!this.exercise) {
            alert("Please enter an exercise name");
            return;
          }
          this.onSubmit(this.exercise, {
            weight: this.weight,
            reps: this.reps,
            sets: this.sets,
          });
          this.close();
        })
    );

    new Setting(contentEl).addButton((btn) =>
      btn.setButtonText("Cancel").onClick(() => this.close())
    );
  }

  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
}

export class SleepInputModal extends Modal {
  duration: number = 8;
  quality: number = 8;
  appleWatchScore?: number;
  onSubmit: (duration: number, quality: number, appleWatchScore?: number) => void;

  constructor(app: App, onSubmit: (duration: number, quality: number, appleWatchScore?: number) => void) {
    super(app);
    this.onSubmit = onSubmit;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: "Log Sleep" });

    new Setting(contentEl)
      .setName("Duration (hours)")
      .setDesc("How many hours did you sleep?")
      .addText((text) =>
        text
          .setPlaceholder("8")
          .setValue("8")
          .onChange((value) => {
            this.duration = parseFloat(value) || 8;
          })
      );

    new Setting(contentEl)
      .setName("Quality (1-10)")
      .setDesc("Rate your sleep quality")
      .addText((text) =>
        text
          .setPlaceholder("8")
          .setValue("8")
          .onChange((value) => {
            this.quality = parseFloat(value) || 8;
          })
      );

    new Setting(contentEl)
      .setName("Apple Watch score")
      .setDesc("Optional: your Apple Watch sleep score")
      .addText((text) =>
        text
          .setPlaceholder("85")
          .onChange((value) => {
            this.appleWatchScore = value ? parseFloat(value) : undefined;
          })
      );

    new Setting(contentEl).addButton((btn) =>
      btn
        .setButtonText("Submit")
        .setCta()
        .onClick(() => {
          this.onSubmit(this.duration, this.quality, this.appleWatchScore);
          this.close();
        })
    );

    new Setting(contentEl).addButton((btn) =>
      btn.setButtonText("Cancel").onClick(() => this.close())
    );
  }

  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
}

export class TrainingLoadInputModal extends Modal {
  load: number = 0;
  onSubmit: (load: number) => void;

  constructor(app: App, onSubmit: (load: number) => void) {
    super(app);
    this.onSubmit = onSubmit;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: "Log Training Load" });

    new Setting(contentEl)
      .setName("Training load")
      .setDesc("Enter your training load from Apple Watch or other source")
      .addText((text) =>
        text
          .setPlaceholder("50")
          .onChange((value) => {
            this.load = parseFloat(value) || 0;
          })
      );

    new Setting(contentEl).addButton((btn) =>
      btn
        .setButtonText("Submit")
        .setCta()
        .onClick(() => {
          if (this.load <= 0) {
            alert("Please enter a valid training load");
            return;
          }
          this.onSubmit(this.load);
          this.close();
        })
    );

    new Setting(contentEl).addButton((btn) =>
      btn.setButtonText("Cancel").onClick(() => this.close())
    );
  }

  onClose() {
    const { contentEl } = this;
    contentEl.empty();
  }
}
