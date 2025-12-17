export function normalize(files) {
  if (files.length === 0) {
    return files;
  }

  // Extract raw values
  const churnValues = files.map(f => f.churn);
  const complexityValues = files.map(f => f.complexity);

  // Calculate min/max for each metric
  const churnMin = Math.min(...churnValues);
  const churnMax = Math.max(...churnValues);
  const complexityMin = Math.min(...complexityValues);
  const complexityMax = Math.max(...complexityValues);

  // Normalize to 0-1 range
  return files.map(file => ({
    ...file,
    normalizedChurn: normalizeValue(file.churn, churnMin, churnMax),
    normalizedComplexity: normalizeValue(file.complexity, complexityMin, complexityMax),
    // Store original ranges for reference
    ranges: {
      churn: { min: churnMin, max: churnMax },
      complexity: { min: complexityMin, max: complexityMax },
    },
  }));
}

function normalizeValue(value, min, max) {
  // Handle edge case where all values are the same
  if (max === min) {
    return 0.5;
  }

  return (value - min) / (max - min);
}

export function denormalizeValue(normalizedValue, min, max) {
  return normalizedValue * (max - min) + min;
}
