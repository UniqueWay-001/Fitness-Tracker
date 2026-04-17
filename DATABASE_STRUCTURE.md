# Fitness Tracker - Database Structure

The databases are stored as JSON files in your Obsidian vault for easy editing and management.

## Nutrition Database

**Location:** `fitness-tracker/databases/nutrition.json`

Edit this file to add or modify foods in the nutrition database.

**Format:**
```json
{
  "Food Name": {
    "calories": 100,
    "protein": 17,
    "carbs": 7,
    "fat": 5
  }
}
```

**Fields per food:**
- `calories`: Calories per serving
- `protein`: Protein in grams per serving
- `carbs`: Carbohydrates in grams per serving
- `fat`: Fat in grams per serving

**Example:**
```json
{
  "Greek Yogurt": {
    "calories": 100,
    "protein": 17,
    "carbs": 7,
    "fat": 5
  },
  "Chicken Breast": {
    "calories": 165,
    "protein": 31,
    "carbs": 0,
    "fat": 3.6
  }
}
```

## Exercise Database

**Location:** `fitness-tracker/databases/exercise.json`

Edit this file to add or modify exercises in the exercise database.

**Format:**
```json
{
  "Exercise Name": {
    "category": "muscle group or type",
    "defaultWeight": 225
  }
}
```

**Fields per exercise:**
- `category`: Type of exercise (e.g., "chest", "legs", "cardio")
- `defaultWeight` (optional): Default weight in pounds for strength exercises

**Example:**
```json
{
  "Bench Press": {
    "category": "chest",
    "defaultWeight": 225
  },
  "Squats": {
    "category": "legs",
    "defaultWeight": 315
  },
  "Running": {
    "category": "cardio"
  }
}
```

## Editing Databases

1. Open the JSON files in your Obsidian vault
2. Add, modify, or remove entries as needed
3. Save the file
4. The plugin will automatically reload the databases next time you use them

**Note:** Ensure the JSON syntax is valid. Invalid JSON will cause the plugin to fall back to empty databases.
