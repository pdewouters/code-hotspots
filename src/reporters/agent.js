import { writeFile } from 'fs/promises';

export async function generateAgentReport(reportData, outputPath) {
  const { files, metadata } = reportData;

  const hotspots = files.filter(f => f.isPriorityHotspot);
  const topHotspots = hotspots.slice(0, 10);

  const markdown = `# Code Hotspots Analysis - Refactoring Plan Request

## Context

This analysis identifies files that are both **frequently changed** (high churn) and **complex** (high cyclomatic complexity). These "hotspots" are prime candidates for refactoring because:

1. High churn means bugs/changes here have outsized impact on development velocity
2. High complexity makes changes error-prone and time-consuming
3. Refactoring these files will have the highest ROI

## Repository

- **Path**: ${metadata.repository}
- **Analysis period**: ${metadata.timeRange}
- **Files analyzed**: ${metadata.analyzedFiles}
- **Priority hotspots found**: ${hotspots.length}

## Priority Hotspots

The following files need refactoring attention, ranked by hotspot score (combination of churn × complexity):

${topHotspots.map((file, i) => `
### ${i + 1}. \`${file.path}\`

| Metric | Value |
|--------|-------|
| Changes in period | ${file.churn} |
| Complexity score | ${file.complexity.toFixed(2)} |
| Lines of code | ${file.loc} |
| Hotspot score | ${file.hotspotScore.toFixed(2)} |

`).join('')}

${hotspots.length > 10 ? `
### Additional Hotspots

${hotspots.slice(10, 25).map(f => `- \`${f.path}\` (${f.churn} changes, complexity: ${f.complexity.toFixed(2)})`).join('\n')}
${hotspots.length > 25 ? `\n... and ${hotspots.length - 25} more` : ''}
` : ''}

## Refactoring Request

Please analyze the top priority hotspots listed above and create a refactoring plan. For each file:

1. **Read the file** and understand its current structure
2. **Identify complexity sources**: Look for deep nesting, long functions, multiple responsibilities, complex conditionals
3. **Propose specific refactoring steps**:
   - Extract functions/methods for reusable logic
   - Split large files into focused modules
   - Simplify conditional logic
   - Improve naming and readability
4. **Consider the churn pattern**: Files with high churn often have unclear boundaries - suggest how to make the code more stable
5. **Prioritize changes** that reduce complexity without changing behavior

Focus on the top 3 files first:
${topHotspots.slice(0, 3).map(f => `- \`${f.path}\``).join('\n')}

## Output Format

For each file, provide:
1. Brief assessment of current issues
2. Proposed refactoring steps (ordered)
3. Expected complexity reduction
4. Any risks or dependencies to consider
`;

  if (outputPath) {
    await writeFile(outputPath, markdown, 'utf-8');
  } else {
    console.log(markdown);
  }

  return markdown;
}
