import simpleGit from 'simple-git';
import { glob } from 'glob';
import { createIgnoreFilter, shouldIgnore } from '../utils/gitignore.js';
import { existsSync } from 'fs';
import { join } from 'path';

export async function calculateChurn(repoPath, options = {}) {
  const {
    since = '12.month',
    include = [],
    exclude = [],
    useGitignore = true,
    subdirectory = null,
  } = options;

  // Normalize subdirectory path (remove leading/trailing slashes)
  const subdir = subdirectory
    ? subdirectory.replace(/^\.?\//, '').replace(/\/$/, '')
    : null;

  const git = simpleGit(repoPath);

  // Verify this is a git repository
  const isRepo = await git.checkIsRepo();
  if (!isRepo) {
    throw new Error(`Not a git repository: ${repoPath}`);
  }

  // Get git log with file names only
  const logResult = await git.raw([
    'log',
    '--format=format:',
    '--name-only',
    `--since=${since}`,
  ]);

  // Count changes per file
  const changeCount = new Map();
  const fileNames = logResult
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0);

  for (const fileName of fileNames) {
    const current = changeCount.get(fileName) || 0;
    changeCount.set(fileName, current + 1);
  }

  // Create ignore filter
  const ig = await createIgnoreFilter(repoPath, useGitignore);

  // Add user-specified exclusions
  if (exclude.length > 0) {
    ig.add(exclude);
  }

  // Filter files
  const filteredFiles = new Map();

  for (const [filePath, count] of changeCount) {
    // Skip files outside subdirectory if specified
    if (subdir && !filePath.startsWith(subdir + '/') && filePath !== subdir) {
      continue;
    }

    // Skip if file doesn't exist anymore
    if (!existsSync(join(repoPath, filePath))) {
      continue;
    }

    // Skip ignored files
    if (shouldIgnore(ig, filePath)) {
      continue;
    }

    // Apply include patterns if specified
    if (include.length > 0) {
      const matches = await matchesAnyPattern(filePath, include, repoPath);
      if (!matches) {
        continue;
      }
    }

    // Only include supported file types
    if (isSupportedFile(filePath)) {
      filteredFiles.set(filePath, count);
    }
  }

  return filteredFiles;
}

async function matchesAnyPattern(filePath, patterns, basePath) {
  for (const pattern of patterns) {
    const matches = await glob(pattern, {
      cwd: basePath,
      nodir: true,
    });
    if (matches.includes(filePath)) {
      return true;
    }
  }
  return false;
}

function isSupportedFile(filePath) {
  const supportedExtensions = [
    '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs',
    '.php',
  ];

  const ext = filePath.slice(filePath.lastIndexOf('.'));
  return supportedExtensions.includes(ext.toLowerCase());
}
