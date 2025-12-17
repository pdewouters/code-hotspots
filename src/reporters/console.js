import Table from 'cli-table3';
import chalk from 'chalk';

export function generateConsoleReport(reportData) {
  const { files, metadata } = reportData;

  // Group files by quadrant
  const hotspots = files.filter(f => f.isPriorityHotspot);
  const stableLegacy = files.filter(f => f.quadrant.id === 'top-left');
  const activeSimple = files.filter(f => f.quadrant.id === 'bottom-right');
  const ideal = files.filter(f => f.quadrant.id === 'bottom-left');

  // Print priority hotspots table
  if (hotspots.length > 0) {
    console.log(chalk.red.bold('\n🔥 PRIORITY HOTSPOTS (High Churn + High Complexity)'));
    console.log(chalk.gray('These files change frequently and are complex - prioritize refactoring\n'));

    const hotspotTable = new Table({
      head: [
        chalk.white('File'),
        chalk.white('Changes'),
        chalk.white('Complexity'),
        chalk.white('LOC'),
        chalk.white('Score'),
      ],
      colWidths: [50, 10, 12, 8, 8],
      style: {
        head: [],
        border: ['gray'],
      },
    });

    for (const file of hotspots.slice(0, 15)) {
      hotspotTable.push([
        truncatePath(file.path, 48),
        chalk.yellow(file.churn),
        chalk.red(file.complexity.toFixed(2)),
        file.loc,
        chalk.red.bold(file.hotspotScore.toFixed(2)),
      ]);
    }

    console.log(hotspotTable.toString());

    if (hotspots.length > 15) {
      console.log(chalk.gray(`  ... and ${hotspots.length - 15} more hotspots`));
    }
  }

  // Print summary by quadrant
  console.log(chalk.white.bold('\n📊 SUMMARY BY QUADRANT\n'));

  const summaryTable = new Table({
    head: [
      chalk.white('Quadrant'),
      chalk.white('Count'),
      chalk.white('Description'),
    ],
    colWidths: [20, 8, 50],
    style: {
      head: [],
      border: ['gray'],
    },
  });

  summaryTable.push(
    [chalk.red('Priority Hotspots'), chalk.red.bold(hotspots.length), 'High churn + high complexity - refactor these!'],
    [chalk.yellow('Stable Legacy'), stableLegacy.length, 'High complexity, low churn - stable, can wait'],
    [chalk.hex('#f97316')('Active & Simple'), activeSimple.length, 'High churn, low complexity - easy to maintain'],
    [chalk.green('Stable & Simple'), ideal.length, 'Low churn + low complexity - ideal state'],
  );

  console.log(summaryTable.toString());

  // Print metadata
  console.log(chalk.gray(`\nAnalysis completed at ${new Date(metadata.analyzedAt).toLocaleString()}`));
  console.log(chalk.gray(`Total files with changes: ${metadata.totalFiles}`));
  console.log(chalk.gray(`Analyzable files: ${metadata.analyzedFiles}`));

  // Recommendations
  if (hotspots.length > 0) {
    console.log(chalk.white.bold('\n💡 RECOMMENDATIONS\n'));

    console.log(chalk.white('Top 3 files to tackle first:'));
    for (const file of hotspots.slice(0, 3)) {
      console.log(chalk.yellow(`  → ${file.path}`));
      console.log(chalk.gray(`    ${file.churn} changes, complexity: ${file.complexity.toFixed(2)}`));
    }

    console.log();
    console.log(chalk.gray('Consider:'));
    console.log(chalk.gray('  • Breaking large files into smaller, focused modules'));
    console.log(chalk.gray('  • Extracting complex logic into well-tested utilities'));
    console.log(chalk.gray('  • Adding comprehensive tests before refactoring'));
  }
}

function truncatePath(path, maxLength) {
  if (path.length <= maxLength) {
    return path;
  }

  const parts = path.split('/');
  let result = parts[parts.length - 1];

  // Add parent directories until we hit the limit
  for (let i = parts.length - 2; i >= 0; i--) {
    const newPath = parts[i] + '/' + result;
    if (newPath.length > maxLength - 3) {
      return '...' + result.slice(-(maxLength - 3));
    }
    result = newPath;
  }

  return result;
}
