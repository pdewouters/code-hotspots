import { analyzeJavaScript } from './javascript.js';
import { analyzePHP } from './php.js';

const LANGUAGE_MAP = {
  '.js': 'javascript',
  '.jsx': 'javascript',
  '.ts': 'javascript',
  '.tsx': 'javascript',
  '.mjs': 'javascript',
  '.cjs': 'javascript',
  '.php': 'php',
};

const ANALYZERS = {
  javascript: analyzeJavaScript,
  php: analyzePHP,
};

export async function calculateComplexity(filePath) {
  const ext = filePath.slice(filePath.lastIndexOf('.')).toLowerCase();
  const language = LANGUAGE_MAP[ext];

  if (!language) {
    return null;
  }

  const analyzer = ANALYZERS[language];
  if (!analyzer) {
    return null;
  }

  return analyzer(filePath);
}

export function getSupportedExtensions() {
  return Object.keys(LANGUAGE_MAP);
}

export function getLanguageForExtension(ext) {
  return LANGUAGE_MAP[ext.toLowerCase()] || null;
}
