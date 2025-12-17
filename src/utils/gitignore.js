import { readFile } from 'fs/promises';
import { join } from 'path';
import ignore from 'ignore';

const DEFAULT_EXCLUSIONS = [
  'node_modules/',
  'vendor/',
  'dist/',
  'build/',
  '.git/',
  '*.min.js',
  '*.bundle.js',
  '*.map',
  'coverage/',
  '.nyc_output/',
  '.cache/',
  'tmp/',
  'temp/',
  '__pycache__/',
  '.pytest_cache/',
  '.tox/',
  'venv/',
  '.venv/',
  'eggs/',
  '*.egg-info/',
  '.idea/',
  '.vscode/',
  '*.log',
  'package-lock.json',
  'yarn.lock',
  'composer.lock',
];

export async function createIgnoreFilter(repoPath, useGitignore = true) {
  const ig = ignore();

  // Always add default exclusions
  ig.add(DEFAULT_EXCLUSIONS);

  if (useGitignore) {
    // Try to parse .gitignore file
    const patterns = await getGitignorePatterns(repoPath);
    if (patterns.length > 0) {
      ig.add(patterns);
    }
  }

  return ig;
}

async function getGitignorePatterns(repoPath) {
  const gitignorePath = join(repoPath, '.gitignore');

  try {
    const content = await readFile(gitignorePath, 'utf-8');
    return content
      .split('\n')
      .map(line => line.trim())
      .filter(line => line && !line.startsWith('#'));
  } catch {
    // .gitignore doesn't exist or can't be read
    return [];
  }
}

export function shouldIgnore(ig, filePath) {
  return ig.ignores(filePath);
}

export { DEFAULT_EXCLUSIONS };
