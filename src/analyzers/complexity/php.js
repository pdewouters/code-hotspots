import { readFile } from 'fs/promises';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

let phpmdAvailable = null;

export async function analyzePHP(filePath) {
  const content = await readFile(filePath, 'utf-8');

  // Skip empty files
  if (!content.trim()) {
    return null;
  }

  // Try PHPMD first if available
  if (await isPHPMDAvailable()) {
    try {
      return await analyzeWithPHPMD(filePath, content);
    } catch {
      // Fall through to fallback
    }
  }

  // Fallback to basic analysis
  return analyzeWithFallback(content);
}

async function isPHPMDAvailable() {
  if (phpmdAvailable !== null) {
    return phpmdAvailable;
  }

  try {
    await execAsync('phpmd --version');
    phpmdAvailable = true;
  } catch {
    phpmdAvailable = false;
  }

  return phpmdAvailable;
}

async function analyzeWithPHPMD(filePath, content) {
  try {
    // Run PHPMD with codesize ruleset and XML output
    const { stdout } = await execAsync(
      `phpmd "${filePath}" xml codesize --minimumpriority 5`,
      { timeout: 30000 }
    );

    // Parse PHPMD XML output
    const violations = parseViolations(stdout);
    const loc = countPHPLinesOfCode(content);

    // Calculate complexity from violations
    let complexity = 0;
    for (const violation of violations) {
      if (violation.rule === 'CyclomaticComplexity') {
        complexity += parseInt(violation.message.match(/\d+/)?.[0] || '0', 10);
      } else if (violation.rule === 'NPathComplexity') {
        complexity += Math.log(parseInt(violation.message.match(/\d+/)?.[0] || '1', 10));
      } else if (violation.rule === 'ExcessiveMethodLength') {
        complexity += 2;
      } else if (violation.rule === 'ExcessiveClassLength') {
        complexity += 5;
      }
    }

    // Add base complexity from LOC
    complexity += loc / 50;

    return {
      complexity: Math.round(complexity * 100) / 100,
      loc,
      details: {
        violations: violations.length,
        phpmd: true,
      },
    };
  } catch (error) {
    // PHPMD may exit with non-zero if violations found, parse anyway
    if (error.stdout) {
      const violations = parseViolations(error.stdout);
      const loc = countPHPLinesOfCode(content);

      let complexity = violations.length * 2 + loc / 50;
      return {
        complexity: Math.round(complexity * 100) / 100,
        loc,
        details: {
          violations: violations.length,
          phpmd: true,
        },
      };
    }
    throw error;
  }
}

function parseViolations(xmlOutput) {
  const violations = [];
  const violationRegex = /<violation[^>]*rule="([^"]+)"[^>]*>([^<]+)<\/violation>/g;
  let match;

  while ((match = violationRegex.exec(xmlOutput)) !== null) {
    violations.push({
      rule: match[1],
      message: match[2].trim(),
    });
  }

  return violations;
}

function analyzeWithFallback(content) {
  const loc = countPHPLinesOfCode(content);
  const metrics = calculatePHPMetrics(content);

  // Simple complexity formula based on code structure
  const complexity =
    (metrics.cyclomaticEstimate * 0.5) +
    (metrics.nestingDepth * 1.5) +
    (metrics.classCount * 2) +
    (metrics.methodCount * 0.5) +
    (loc / 100);

  return {
    complexity: Math.round(complexity * 100) / 100,
    loc,
    details: {
      classCount: metrics.classCount,
      methodCount: metrics.methodCount,
      nestingDepth: metrics.nestingDepth,
      cyclomaticEstimate: metrics.cyclomaticEstimate,
      fallback: true,
    },
  };
}

function countPHPLinesOfCode(content) {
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

    // Skip empty lines, single-line comments, and PHP doc comments
    if (trimmed && !trimmed.startsWith('//') && !trimmed.startsWith('#') && !trimmed.startsWith('*')) {
      loc++;
    }
  }

  return loc;
}

function calculatePHPMetrics(content) {
  // Count classes
  const classCount = (content.match(/\b(class|interface|trait)\s+\w+/g) || []).length;

  // Count methods/functions
  const methodCount = (content.match(/\b(function)\s+\w+/g) || []).length;

  // Estimate cyclomatic complexity based on control structures
  const controlStructures = [
    /\bif\s*\(/g,
    /\belseif\s*\(/g,
    /\belse\s*{/g,
    /\bwhile\s*\(/g,
    /\bfor\s*\(/g,
    /\bforeach\s*\(/g,
    /\bswitch\s*\(/g,
    /\bcase\s+/g,
    /\bcatch\s*\(/g,
    /\?\?/g,
    /\?\s*:/g,
    /&&/g,
    /\|\|/g,
  ];

  let cyclomaticEstimate = 1; // Base complexity
  for (const pattern of controlStructures) {
    cyclomaticEstimate += (content.match(pattern) || []).length;
  }

  // Calculate max nesting depth
  const nestingDepth = calculateNestingDepth(content);

  return {
    classCount,
    methodCount,
    cyclomaticEstimate,
    nestingDepth,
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
