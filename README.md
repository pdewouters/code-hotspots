# code-hotspots

Identify refactoring priorities by combining **git churn** (change frequency) with **code complexity** to visualize hotspots in your codebase.

## What are Hotspots?

Files are plotted on a scatter chart with churn on the X-axis and complexity on the Y-axis, creating four quadrants:

| Quadrant | Description | Action |
|----------|-------------|--------|
| Bottom-left | Low churn, low complexity | Ignore - ideal state |
| Top-left | High complexity, low churn | Deprioritize - stable legacy |
| Bottom-right | High churn, low complexity | Acceptable - easy to maintain |
| **Top-right** | **High churn + high complexity** | **PRIORITY HOTSPOTS** |

## Installation

```bash
npm install -g code-hotspots
```

Or run directly with npx:

```bash
npx code-hotspots
```

## Usage

```bash
# Analyze current directory
code-hotspots

# Analyze specific repository
code-hotspots /path/to/repo

# Generate interactive HTML chart
code-hotspots --format html --output hotspots.html

# Export as JSON for CI integration
code-hotspots --format json --output analysis.json

# Analyze last 6 months instead of default 12
code-hotspots --since 6.month

# Focus on specific file patterns
code-hotspots --include "src/**/*.ts" --exclude "**/*.test.ts"

# Show top 20 files instead of default 50
code-hotspots --top 20
```

## CLI Options

| Option | Default | Description |
|--------|---------|-------------|
| `--since` | `12.month` | Git log time range |
| `--include` | `**/*` | Glob patterns to include |
| `--exclude` | `[]` | Glob patterns to exclude |
| `-o, --output` | `stdout` | Output file path |
| `-f, --format` | `console` | Output format: console, html, json |
| `--top` | `50` | Limit to top N files by hotspot score |
| `--no-gitignore` | `false` | Disable .gitignore parsing |

## Supported Languages

- **JavaScript/TypeScript**: `.js`, `.jsx`, `.ts`, `.tsx`, `.mjs`, `.cjs`
- **PHP**: `.php` (uses PHPMD if available, falls back to LOC-based analysis)

## Output Formats

### Console (default)

Displays priority hotspots in a formatted table with recommendations.

### HTML Chart

Interactive scatter plot with:
- Color-coded quadrants
- Hover tooltips with file details
- Click to copy file path
- Search/filter input
- Zoom and pan support

### JSON

Machine-readable format for CI integration and custom tooling.

## How It Works

1. **Git Churn Analysis**: Counts how many times each file has been modified in the specified time range using `git log`

2. **Complexity Analysis**:
   - JavaScript/TypeScript: Uses `escomplex` for cyclomatic complexity, Halstead metrics, and maintainability index
   - PHP: Uses PHPMD if available, or falls back to LOC-based analysis

3. **Normalization**: Scores are normalized to a 0-1 range for fair comparison

4. **Classification**: Files are classified into quadrants based on median thresholds

5. **Scoring**: Hotspot score is calculated using a weighted formula that prioritizes files in the upper-right quadrant

## Default Exclusions

The following patterns are excluded by default:
- `node_modules/`
- `vendor/`
- `dist/`, `build/`
- `.git/`
- `*.min.js`, `*.bundle.js`
- `coverage/`
- Lock files (`package-lock.json`, `yarn.lock`, etc.)

Additional exclusions are loaded from your `.gitignore` file.

## Requirements

- Node.js 18+
- Git repository

## License

MIT
