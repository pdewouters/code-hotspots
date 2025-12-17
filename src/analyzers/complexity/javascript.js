import { readFile } from 'fs/promises';
import escomplex from 'escomplex';

export async function analyzeJavaScript(filePath) {
  const content = await readFile(filePath, 'utf-8');

  // Skip empty files
  if (!content.trim()) {
    return null;
  }

  try {
    // Determine module type and parsing options
    const isModule = filePath.endsWith('.mjs') ||
                     filePath.endsWith('.ts') ||
                     filePath.endsWith('.tsx') ||
                     content.includes('import ') ||
                     content.includes('export ');

    const options = {
      sourceType: isModule ? 'module' : 'script',
      loc: true,
    };

    // For TypeScript files, strip types for basic analysis
    let sourceCode = content;
    if (filePath.endsWith('.ts') || filePath.endsWith('.tsx')) {
      sourceCode = stripTypeScript(content);
    }

    const result = escomplex.analyse(sourceCode, options);

    // Calculate aggregate complexity
    const aggregateComplexity = calculateAggregateComplexity(result);
    const loc = countLinesOfCode(content);

    return {
      complexity: aggregateComplexity,
      loc,
      details: {
        cyclomatic: result.aggregate?.cyclomatic || 0,
        halsteadDifficulty: result.aggregate?.halstead?.difficulty || 0,
        halsteadVolume: result.aggregate?.halstead?.volume || 0,
        maintainability: result.maintainability || 0,
        functionCount: result.functions?.length || 0,
        averageFunctionComplexity: calculateAverageFunctionComplexity(result),
      },
    };
  } catch (error) {
    // If escomplex fails, fall back to LOC-based complexity
    return fallbackComplexity(content);
  }
}

function calculateAggregateComplexity(result) {
  // Weighted complexity score combining multiple metrics
  const cyclomatic = result.aggregate?.cyclomatic || 1;
  const halsteadDifficulty = result.aggregate?.halstead?.difficulty || 0;
  const functionCount = result.functions?.length || 0;

  // Calculate average function complexity
  let avgFunctionComplexity = 0;
  if (result.functions && result.functions.length > 0) {
    const totalFunctionComplexity = result.functions.reduce(
      (sum, fn) => sum + (fn.cyclomatic || 1),
      0
    );
    avgFunctionComplexity = totalFunctionComplexity / result.functions.length;
  }

  // Weighted score (higher = more complex)
  const complexity =
    (cyclomatic * 0.4) +
    (halsteadDifficulty * 0.3) +
    (avgFunctionComplexity * 0.2) +
    (Math.log(functionCount + 1) * 0.1 * 10);

  return Math.round(complexity * 100) / 100;
}

function calculateAverageFunctionComplexity(result) {
  if (!result.functions || result.functions.length === 0) {
    return 0;
  }

  const total = result.functions.reduce(
    (sum, fn) => sum + (fn.cyclomatic || 1),
    0
  );

  return Math.round((total / result.functions.length) * 100) / 100;
}

function countLinesOfCode(content) {
  const lines = content.split('\n');
  let loc = 0;
  let inBlockComment = false;

  for (const line of lines) {
    const trimmed = line.trim();

    // Handle block comments
    if (inBlockComment) {
      if (trimmed.includes('*/')) {
        inBlockComment = false;
      }
      continue;
    }

    if (trimmed.startsWith('/*')) {
      if (!trimmed.includes('*/')) {
        inBlockComment = true;
      }
      continue;
    }

    // Skip empty lines and single-line comments
    if (trimmed && !trimmed.startsWith('//')) {
      loc++;
    }
  }

  return loc;
}

function stripTypeScript(content) {
  // Basic TypeScript stripping - remove type annotations
  // This is a simplified approach; complex TS may still fail
  return content
    // Remove type annotations after colons
    .replace(/:\s*[A-Za-z<>[\]|&(),\s\n]+(?=[,;)\]=\n{])/g, '')
    // Remove interface/type declarations
    .replace(/^(export\s+)?(interface|type)\s+\w+[^{]*\{[^}]*\}/gm, '')
    // Remove generic type parameters
    .replace(/<[A-Za-z,\s]+>/g, '')
    // Remove 'as' type assertions
    .replace(/\s+as\s+\w+/g, '')
    // Remove non-null assertions
    .replace(/!/g, '');
}

function fallbackComplexity(content) {
  // Simple fallback using line count and nesting
  const loc = countLinesOfCode(content);
  const nestingDepth = calculateNestingDepth(content);
  const functionCount = (content.match(/function\s+\w+|=>\s*{|=>\s*[^{]/g) || []).length;

  // Simple complexity formula
  const complexity = (loc / 10) + (nestingDepth * 2) + (functionCount * 0.5);

  return {
    complexity: Math.round(complexity * 100) / 100,
    loc,
    details: {
      cyclomatic: 0,
      halsteadDifficulty: 0,
      halsteadVolume: 0,
      maintainability: 0,
      functionCount,
      averageFunctionComplexity: 0,
      fallback: true,
    },
  };
}

function calculateNestingDepth(content) {
  let maxDepth = 0;
  let currentDepth = 0;

  for (const char of content) {
    if (char === '{') {
      currentDepth++;
      maxDepth = Math.max(maxDepth, currentDepth);
    } else if (char === '}') {
      currentDepth--;
    }
  }

  return maxDepth;
}
