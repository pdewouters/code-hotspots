import { writeFile } from 'fs/promises';

export async function generateJsonReport(reportData, outputPath) {
  const output = {
    metadata: reportData.metadata,
    thresholds: reportData.thresholds,
    summary: generateSummary(reportData.files),
    files: reportData.files.map(formatFileForJson),
  };

  const json = JSON.stringify(output, null, 2);

  if (outputPath) {
    await writeFile(outputPath, json, 'utf-8');
  } else {
    console.log(json);
  }

  return output;
}

function generateSummary(files) {
  const hotspots = files.filter(f => f.isPriorityHotspot);
  const stableLegacy = files.filter(f => f.quadrant.id === 'top-left');
  const activeSimple = files.filter(f => f.quadrant.id === 'bottom-right');
  const ideal = files.filter(f => f.quadrant.id === 'bottom-left');

  return {
    totalFiles: files.length,
    byQuadrant: {
      priorityHotspots: hotspots.length,
      stableLegacy: stableLegacy.length,
      activeSimple: activeSimple.length,
      stableSimple: ideal.length,
    },
    averages: {
      churn: average(files.map(f => f.churn)),
      complexity: average(files.map(f => f.complexity)),
      loc: average(files.map(f => f.loc)),
      hotspotScore: average(files.map(f => f.hotspotScore)),
    },
  };
}

function formatFileForJson(file) {
  return {
    path: file.path,
    metrics: {
      churn: file.churn,
      complexity: file.complexity,
      loc: file.loc,
      normalizedChurn: file.normalizedChurn,
      normalizedComplexity: file.normalizedComplexity,
    },
    classification: {
      quadrant: file.quadrant.id,
      quadrantName: file.quadrant.name,
      isPriorityHotspot: file.isPriorityHotspot,
      hotspotScore: file.hotspotScore,
    },
    details: file.details,
  };
}

function average(values) {
  if (values.length === 0) return 0;
  const sum = values.reduce((a, b) => a + b, 0);
  return Math.round((sum / values.length) * 100) / 100;
}
