# Nutrition Tracker

An Obsidian plugin that processes meal log notes and generates daily nutrition reports with macro breakdowns and goal-tracking charts.

## Features

- Parses food log notes from your vault (supports frontmatter, inline properties, and pipe-separated lists)
- Looks up foods in a local database (JSON, per-note frontmatter, inline properties, or pipe-separated format)
- Generates per-entry nutrition reports with itemized macros and Mermaid pie charts for calorie and protein goals
- Marks processed entries automatically so they are never double-counted
- Configurable daily targets for calories and protein

## Vault Layout

The plugin looks for the following folders. You can use either the `Food/` prefix or top-level versions — whichever exists will be used automatically.

| Purpose           | Primary path      | Fallback path |
|-------------------|-------------------|---------------|
| Food database     | `Food/Database/`  | `Database/`   |
| Meal log entries  | `Food/Entries/`   | `Entries/`    |
| Generated reports | `Food/Reports/`   | `Reports/`    |

## Food Database Format

Each item in the database can be stored as any of the following:

**Frontmatter in a `.md` note:**
```yaml
---
name: Chicken Breast
calories: 165
protein: 31
carbs: 0
fat: 3.6
---
```

**Inline properties in the note body:**
```
Calories:: 165
Protein:: 31
Carbs:: 0
Fat:: 3.6
```

**Pipe-separated row:**
```
Chicken Breast | 165 | 31 | 0 | 3.6
```

**JSON array (`Database.base`):**
```json
[
  { "food": "Chicken Breast", "calories": 165, "protein": 31, "carbs": 0, "fat": 3.6 }
]
```

If calories are omitted, they are computed from macros using standard Atwater factors (protein: 4 kcal/g, carbs: 4 kcal/g, fat: 9 kcal/g).

## Food Log Entry Format

Create a note in `Food/Entries/` (or `Entries/`) with any of the following:

**Frontmatter items list:**
```yaml
---
type: food-log
date: 2024-01-15
items:
  - Chicken Breast | 150
  - Rice | 200
  - Broccoli | 100
---
```

**Markdown list in the body:**
```
- Chicken Breast | 150
- Rice | 200
- Broccoli | 100
```

Amounts are in grams relative to a 100g baseline. Wiki links (`[[Chicken Breast]]`) are also supported in the items list.

## Usage

1. Add food items to your database folder.
2. Create a meal log entry with a `date` in the frontmatter.
3. Run **Process New Food Logs** via the command palette or the ribbon icon (🍴).
4. A report note will be created in your reports folder with a macro summary and progress charts.

## Settings

| Setting                  | Default | Description                        |
|--------------------------|---------|------------------------------------|
| Daily calorie target     | 2500    | Target caloric intake per day (kcal) |
| Daily protein target (g) | 150     | Target protein intake per day (g)  |

## Installation

1. Download `main.js`, `styles.css`, and `manifest.json` from the latest release.
2. Copy them to `<YourVault>/.obsidian/plugins/nutrition-tracker/`.
3. Enable the plugin in **Settings → Community Plugins**.

## Development

Requirements: Node.js v16+

```bash
npm install
npm run dev   # watch mode
```

See the [Obsidian Plugin Developer Docs](https://docs.obsidian.md) for more detail.
