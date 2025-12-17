export const QUADRANTS = {
  BOTTOM_LEFT: {
    id: 'bottom-left',
    name: 'Stable & Simple',
    description: 'Low churn, low complexity - ideal state',
    action: 'Ignore',
    color: '#22c55e', // green
  },
  TOP_LEFT: {
    id: 'top-left',
    name: 'Stable Legacy',
    description: 'High complexity, low churn - stable legacy code',
    action: 'Deprioritize',
    color: '#eab308', // yellow
  },
  BOTTOM_RIGHT: {
    id: 'bottom-right',
    name: 'Active & Simple',
    description: 'High churn, low complexity - easy to maintain',
    action: 'Acceptable',
    color: '#f97316', // orange
  },
  TOP_RIGHT: {
    id: 'top-right',
    name: 'Priority Hotspots',
    description: 'High churn, high complexity - refactoring priority',
    action: 'Priority',
    color: '#ef4444', // red
  },
};

export function classifyHotspots(files) {
  if (files.length === 0) {
    return files;
  }

  // Calculate medians for threshold
  const churnMedian = median(files.map(f => f.normalizedChurn));
  const complexityMedian = median(files.map(f => f.normalizedComplexity));

  return files.map(file => {
    const quadrant = getQuadrant(file, churnMedian, complexityMedian);
    const isPriorityHotspot = quadrant.id === 'top-right';

    // Calculate hotspot score (higher = more urgent to refactor)
    // Prioritizes files that are both high churn AND high complexity
    const hotspotScore = calculateHotspotScore(file, churnMedian, complexityMedian);

    return {
      ...file,
      quadrant,
      isPriorityHotspot,
      hotspotScore,
      thresholds: {
        churn: churnMedian,
        complexity: complexityMedian,
      },
    };
  });
}

function getQuadrant(file, churnMedian, complexityMedian) {
  const highChurn = file.normalizedChurn > churnMedian;
  const highComplexity = file.normalizedComplexity > complexityMedian;

  if (highChurn && highComplexity) {
    return QUADRANTS.TOP_RIGHT;
  }
  if (!highChurn && highComplexity) {
    return QUADRANTS.TOP_LEFT;
  }
  if (highChurn && !highComplexity) {
    return QUADRANTS.BOTTOM_RIGHT;
  }
  return QUADRANTS.BOTTOM_LEFT;
}

function calculateHotspotScore(file, churnMedian, complexityMedian) {
  // Distance from origin in normalized space, weighted toward upper-right
  // Files above both medians get a bonus multiplier

  const churnScore = file.normalizedChurn;
  const complexityScore = file.normalizedComplexity;

  // Base score: geometric mean of churn and complexity
  let score = Math.sqrt(churnScore * complexityScore);

  // Bonus for being above median on both axes (priority hotspot)
  if (churnScore > churnMedian && complexityScore > complexityMedian) {
    score *= 1.5;
  }

  // Additional weight for extreme values
  if (churnScore > 0.8 || complexityScore > 0.8) {
    score *= 1.2;
  }

  return Math.round(score * 100) / 100;
}

function median(values) {
  if (values.length === 0) {
    return 0;
  }

  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);

  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }

  return sorted[mid];
}

export { median };
