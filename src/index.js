#!/usr/bin/env node

import { Command } from 'commander';
import { resolve } from 'path';
import chalk from 'chalk';
import { calculateChurn } from './analyzers/churn.js';
import { calculateComplexity } from './analyzers/complexity/index.js';
import { normalize } from './processors/normalizer.js';
import { classifyHotspots } from './processors/classifier.js';
import { generateChart } from './reporters/chart.js';
import { generateConsoleReport } from './reporters/console.js';
import { generateJsonReport } from './reporters/json.js';
import { generateAgentReport } from './reporters/agent.js';

const program = new Command();

program
  .name('code-hotspots')
  .description('Identify refactoring priorities by combining git churn with code complexity')
  .version('1.0.0')
  .argument('[path]', 'Path to repository', '.')
  .option('--since <period>', 'Git log time range', '12.month')
  .option('--include <patterns...>', 'Glob patterns to include')
  .option('--exclude <patterns...>', 'Glob patterns to exclude')
  .option('-o, --output <file>', 'Output file path')
  .option('-f, --format <type>', 'Output format: console, html, json, agent', 'console')
  .option('--top <n>', 'Limit to top N files by hotspot score', '50')
  .option('--no-gitignore', 'Disable .gitignore parsing')
  .option('-s, --subdir <path>', 'Only analyze files in this subdirectory')
  .action(async (repoPath, options) => {
    try {
      const gitRoot = resolve(repoPath);
      const subdirectory = options.subdir?.replace(/^\//, '') || null;

      console.log(chalk.blue('🔍 Analyzing:'), gitRoot);
      if (subdirectory) {
        console.log(chalk.blue('   Subdirectory:'), subdirectory);
      }
      console.log(chalk.gray(`   Time range: ${options.since}`));
      console.log();

      // Step 1: Calculate git churn
      console.log(chalk.yellow('📊 Calculating git churn...'));
      const churnData = await calculateChurn(gitRoot, {
        since: options.since,
        include: options.include,
        exclude: options.exclude,
        useGitignore: options.gitignore,
        subdirectory,
      });

      if (churnData.size === 0) {
        console.log(chalk.red('No files found with git history in the specified range.'));
        process.exit(1);
      }

      console.log(chalk.gray(`   Found ${churnData.size} files with changes`));

      // Step 2: Calculate complexity for each file
      console.log(chalk.yellow('🧮 Calculating complexity...'));
      const filesWithComplexity = [];
      let processed = 0;
      const total = churnData.size;

      for (const [filePath, changeCount] of churnData) {
        processed++;
        process.stdout.write(chalk.gray(`\r   Processing ${processed}/${total}...`));

        try {
          const complexity = await calculateComplexity(resolve(gitRoot, filePath));
          if (complexity !== null) {
            filesWithComplexity.push({
              path: filePath,
              churn: changeCount,
              complexity: complexity.complexity,
              loc: complexity.loc,
              details: complexity.details,
            });
          }
        } catch {
          // Skip files that can't be analyzed
        }
      }
      console.log(); // New line after progress

      if (filesWithComplexity.length === 0) {
        console.log(chalk.red('No analyzable files found.'));
        process.exit(1);
      }

      console.log(chalk.gray(`   Analyzed ${filesWithComplexity.length} files`));

      // Step 3: Normalize scores
      console.log(chalk.yellow('📐 Normalizing scores...'));
      const normalizedFiles = normalize(filesWithComplexity);

      // Step 4: Classify into quadrants
      console.log(chalk.yellow('🎯 Classifying hotspots...'));
      const classifiedFiles = classifyHotspots(normalizedFiles);

      // Step 5: Sort by hotspot score
      const topN = parseInt(options.top, 10);
      const allFilesSorted = classifiedFiles.sort((a, b) => b.hotspotScore - a.hotspotScore);
      const topFiles = allFilesSorted.slice(0, topN);

      // Step 6: Generate output
      console.log(chalk.yellow('📄 Generating report...'));
      console.log();

      const reportData = {
        files: topFiles,
        allFiles: allFilesSorted, // Full dataset for chart visualization
        metadata: {
          repository: gitRoot,
          analyzedAt: new Date().toISOString(),
          timeRange: options.since,
          totalFiles: churnData.size,
          analyzedFiles: filesWithComplexity.length,
        },
        thresholds: {
          churnMedian: classifiedFiles.length > 0 ? classifiedFiles[0].thresholds?.churn : 0,
          complexityMedian: classifiedFiles.length > 0 ? classifiedFiles[0].thresholds?.complexity : 0,
        },
      };

      switch (options.format) {
        case 'html':
          await generateChart(reportData, options.output || 'hotspots.html');
          console.log(chalk.green(`✅ Chart saved to ${options.output || 'hotspots.html'}`));
          break;
        case 'json':
          await generateJsonReport(reportData, options.output);
          if (options.output) {
            console.log(chalk.green(`✅ JSON saved to ${options.output}`));
          }
          break;
        case 'agent':
          await generateAgentReport(reportData, options.output);
          if (options.output) {
            console.log(chalk.green(`✅ Agent prompt saved to ${options.output}`));
          }
          break;
        case 'console':
        default:
          generateConsoleReport(reportData);
          break;
      }

      // Summary
      const hotspots = allFilesSorted.filter(f => f.isPriorityHotspot);
      if (hotspots.length > 0) {
        console.log();
        console.log(chalk.red.bold(`⚠️  Found ${hotspots.length} priority hotspot(s) requiring attention!`));
      }

    } catch (error) {
      console.error(chalk.red('Error:'), error.message);
      process.exit(1);
    }
  });

program.parse();
