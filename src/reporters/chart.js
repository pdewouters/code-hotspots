import { writeFile } from 'fs/promises';
import { QUADRANTS } from '../processors/classifier.js';

export async function generateChart(reportData, outputPath) {
  const html = generateChartHTML(reportData);
  await writeFile(outputPath, html, 'utf-8');
}

function generateChartHTML(reportData) {
  const { files, allFiles, metadata, thresholds } = reportData;

  // Use all files for chart visualization, fall back to files if allFiles not provided
  const chartFiles = allFiles || files;

  // Prepare data for Chart.js
  const chartData = chartFiles.map(file => ({
    x: file.normalizedChurn,
    y: file.normalizedComplexity,
    path: file.path,
    churn: file.churn,
    complexity: file.complexity,
    loc: file.loc,
    quadrant: file.quadrant.name,
    hotspotScore: file.hotspotScore,
    color: file.quadrant.color,
  }));

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Code Hotspots Analysis</title>
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1"></script>
  <script src="https://cdn.jsdelivr.net/npm/chartjs-plugin-zoom@2.0.1"></script>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background: #0f172a;
      color: #e2e8f0;
      min-height: 100vh;
      padding: 20px;
    }

    .container {
      max-width: 1400px;
      margin: 0 auto;
    }

    header {
      margin-bottom: 24px;
    }

    h1 {
      font-size: 24px;
      font-weight: 600;
      margin-bottom: 8px;
    }

    .metadata {
      font-size: 14px;
      color: #94a3b8;
    }

    .controls {
      display: flex;
      gap: 16px;
      margin-bottom: 20px;
      flex-wrap: wrap;
      align-items: center;
    }

    .search-box {
      flex: 1;
      min-width: 250px;
    }

    .search-box input {
      width: 100%;
      padding: 10px 14px;
      border: 1px solid #334155;
      border-radius: 8px;
      background: #1e293b;
      color: #e2e8f0;
      font-size: 14px;
    }

    .search-box input:focus {
      outline: none;
      border-color: #3b82f6;
    }

    .stats {
      display: flex;
      gap: 20px;
      font-size: 14px;
    }

    .stat {
      padding: 8px 16px;
      background: #1e293b;
      border-radius: 8px;
    }

    .stat-value {
      font-weight: 600;
      color: #f8fafc;
    }

    .chart-container {
      position: relative;
      background: #1e293b;
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 24px;
    }

    .chart-wrapper {
      position: relative;
      height: 500px;
    }

    .legend {
      display: flex;
      gap: 24px;
      margin-top: 16px;
      flex-wrap: wrap;
      justify-content: center;
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
    }

    .legend-color {
      width: 12px;
      height: 12px;
      border-radius: 50%;
    }

    .files-table {
      background: #1e293b;
      border-radius: 12px;
      overflow: hidden;
    }

    .table-header {
      padding: 16px 20px;
      border-bottom: 1px solid #334155;
      font-weight: 600;
    }

    table {
      width: 100%;
      border-collapse: collapse;
    }

    th, td {
      padding: 12px 20px;
      text-align: left;
      border-bottom: 1px solid #334155;
    }

    th {
      background: #0f172a;
      font-weight: 500;
      font-size: 13px;
      color: #94a3b8;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    td {
      font-size: 14px;
    }

    tr:hover {
      background: #334155;
    }

    .file-path {
      font-family: 'SF Mono', Monaco, 'Courier New', monospace;
      font-size: 13px;
      cursor: pointer;
    }

    .file-path:hover {
      color: #3b82f6;
    }

    .quadrant-badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 500;
    }

    .hotspot-score {
      font-weight: 600;
    }

    .score-high {
      color: #ef4444;
    }

    .score-medium {
      color: #f97316;
    }

    .score-low {
      color: #22c55e;
    }

    .tooltip {
      position: fixed;
      background: #1e293b;
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 12px;
      font-size: 13px;
      pointer-events: none;
      z-index: 1000;
      max-width: 400px;
      box-shadow: 0 10px 25px rgba(0,0,0,0.3);
      display: none;
    }

    .tooltip-title {
      font-weight: 600;
      margin-bottom: 8px;
      word-break: break-all;
    }

    .tooltip-row {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      margin-bottom: 4px;
    }

    .tooltip-label {
      color: #94a3b8;
    }

    .copied-toast {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: #22c55e;
      color: #fff;
      padding: 10px 20px;
      border-radius: 8px;
      font-size: 14px;
      opacity: 0;
      transition: opacity 0.3s;
    }

    .copied-toast.show {
      opacity: 1;
    }

    .reset-zoom {
      padding: 8px 16px;
      background: #334155;
      border: none;
      border-radius: 8px;
      color: #e2e8f0;
      cursor: pointer;
      font-size: 13px;
    }

    .reset-zoom:hover {
      background: #475569;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>Code Hotspots Analysis</h1>
      <div class="metadata">
        <span>Repository: ${escapeHtml(metadata.repository)}</span> |
        <span>Time range: ${escapeHtml(metadata.timeRange)}</span> |
        <span>Analyzed: ${new Date(metadata.analyzedAt).toLocaleString()}</span>
      </div>
    </header>

    <div class="controls">
      <div class="search-box">
        <input type="text" id="filter" placeholder="Filter files by path..." />
      </div>
      <button class="reset-zoom" onclick="resetZoom()">Reset Zoom</button>
      <div class="stats">
        <div class="stat">
          <span class="stat-value" id="hotspot-count">${chartFiles.filter(f => f.isPriorityHotspot).length}</span>
          hotspots
        </div>
        <div class="stat">
          <span class="stat-value">${metadata.analyzedFiles}</span>
          files analyzed
        </div>
      </div>
    </div>

    <div class="chart-container">
      <div class="chart-wrapper">
        <canvas id="chart"></canvas>
      </div>
      <div class="legend">
        ${Object.values(QUADRANTS).map(q => `
          <div class="legend-item">
            <div class="legend-color" style="background: ${q.color}"></div>
            <span>${q.name}</span>
          </div>
        `).join('')}
      </div>
    </div>

    <div class="files-table">
      <div class="table-header">All Files by Hotspot Score (showing ${Math.min(100, chartFiles.length)} of ${chartFiles.length})</div>
      <table>
        <thead>
          <tr>
            <th>File</th>
            <th>Changes</th>
            <th>Complexity</th>
            <th>LOC</th>
            <th>Score</th>
            <th>Quadrant</th>
          </tr>
        </thead>
        <tbody id="files-tbody">
          ${chartFiles.slice(0, 100).map(file => `
            <tr data-path="${escapeHtml(file.path)}">
              <td class="file-path" onclick="copyPath('${escapeHtml(file.path)}')">${escapeHtml(file.path)}</td>
              <td>${file.churn}</td>
              <td>${file.complexity.toFixed(2)}</td>
              <td>${file.loc}</td>
              <td>${file.hotspotScore.toFixed(2)}</td>
              <td>
                <span class="quadrant-badge" style="background: ${file.quadrant.color}20; color: ${file.quadrant.color}">
                  ${file.quadrant.name}
                </span>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  </div>

  <div class="tooltip" id="tooltip"></div>
  <div class="copied-toast" id="copied-toast">Path copied to clipboard!</div>

  <script>
    const chartData = ${JSON.stringify(chartData)};
    const thresholds = ${JSON.stringify(thresholds)};

    // Group data by quadrant for different colors
    const datasets = [];
    const quadrantGroups = {};

    chartData.forEach(point => {
      const key = point.quadrant;
      if (!quadrantGroups[key]) {
        quadrantGroups[key] = {
          data: [],
          color: point.color,
        };
      }
      quadrantGroups[key].data.push(point);
    });

    Object.entries(quadrantGroups).forEach(([name, group]) => {
      datasets.push({
        label: name,
        data: group.data.map(p => ({ x: p.x, y: p.y, meta: p })),
        backgroundColor: group.color + 'cc',
        borderColor: group.color,
        borderWidth: 1,
        pointRadius: 6,
        pointHoverRadius: 10,
      });
    });

    const ctx = document.getElementById('chart').getContext('2d');
    const chart = new Chart(ctx, {
      type: 'scatter',
      data: { datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        scales: {
          x: {
            title: {
              display: true,
              text: 'Churn (Change Frequency)',
              color: '#94a3b8',
            },
            min: 0,
            max: 1,
            grid: {
              color: '#334155',
            },
            ticks: {
              color: '#94a3b8',
            },
          },
          y: {
            title: {
              display: true,
              text: 'Complexity',
              color: '#94a3b8',
            },
            min: 0,
            max: 1,
            grid: {
              color: '#334155',
            },
            ticks: {
              color: '#94a3b8',
            },
          },
        },
        plugins: {
          legend: {
            display: false,
          },
          tooltip: {
            enabled: false,
            external: function(context) {
              const tooltip = document.getElementById('tooltip');
              if (context.tooltip.opacity === 0) {
                tooltip.style.display = 'none';
                return;
              }

              const dataPoint = context.tooltip.dataPoints[0];
              const meta = dataPoint.raw.meta;

              tooltip.innerHTML = \`
                <div class="tooltip-title">\${meta.path}</div>
                <div class="tooltip-row"><span class="tooltip-label">Changes:</span> <span>\${meta.churn}</span></div>
                <div class="tooltip-row"><span class="tooltip-label">Complexity:</span> <span>\${meta.complexity.toFixed(2)}</span></div>
                <div class="tooltip-row"><span class="tooltip-label">LOC:</span> <span>\${meta.loc}</span></div>
                <div class="tooltip-row"><span class="tooltip-label">Hotspot Score:</span> <span>\${meta.hotspotScore.toFixed(2)}</span></div>
                <div class="tooltip-row"><span class="tooltip-label">Quadrant:</span> <span>\${meta.quadrant}</span></div>
              \`;

              tooltip.style.display = 'block';
              tooltip.style.left = context.tooltip.caretX + 10 + 'px';
              tooltip.style.top = context.tooltip.caretY + 10 + 'px';
            },
          },
          zoom: {
            pan: {
              enabled: true,
              mode: 'xy',
              modifierKey: 'shift', // Hold Shift + drag to pan
            },
            zoom: {
              wheel: {
                enabled: true,
              },
              pinch: {
                enabled: true,
              },
              mode: 'xy',
            },
          },
        },
        onClick: function(e, elements) {
          if (elements.length > 0) {
            const meta = elements[0].element.$context.raw.meta;
            copyPath(meta.path);
          }
        },
      },
      plugins: [{
        id: 'quadrantBackground',
        beforeDraw: function(chart) {
          const ctx = chart.ctx;
          const xAxis = chart.scales.x;
          const yAxis = chart.scales.y;

          const midX = xAxis.getPixelForValue(thresholds.churnMedian || 0.5);
          const midY = yAxis.getPixelForValue(thresholds.complexityMedian || 0.5);

          // Bottom-left (green)
          ctx.fillStyle = '#22c55e10';
          ctx.fillRect(xAxis.left, midY, midX - xAxis.left, yAxis.bottom - midY);

          // Top-left (yellow)
          ctx.fillStyle = '#eab30810';
          ctx.fillRect(xAxis.left, yAxis.top, midX - xAxis.left, midY - yAxis.top);

          // Bottom-right (orange)
          ctx.fillStyle = '#f9731610';
          ctx.fillRect(midX, midY, xAxis.right - midX, yAxis.bottom - midY);

          // Top-right (red)
          ctx.fillStyle = '#ef444410';
          ctx.fillRect(midX, yAxis.top, xAxis.right - midX, midY - yAxis.top);

          // Draw threshold lines
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1;
          ctx.setLineDash([5, 5]);

          ctx.beginPath();
          ctx.moveTo(midX, yAxis.top);
          ctx.lineTo(midX, yAxis.bottom);
          ctx.stroke();

          ctx.beginPath();
          ctx.moveTo(xAxis.left, midY);
          ctx.lineTo(xAxis.right, midY);
          ctx.stroke();

          ctx.setLineDash([]);
        },
      }],
    });

    function resetZoom() {
      chart.resetZoom();
    }

    function copyPath(path) {
      navigator.clipboard.writeText(path).then(() => {
        const toast = document.getElementById('copied-toast');
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2000);
      });
    }

    // Filter functionality
    document.getElementById('filter').addEventListener('input', function(e) {
      const query = e.target.value.toLowerCase();
      const rows = document.querySelectorAll('#files-tbody tr');

      rows.forEach(row => {
        const path = row.dataset.path.toLowerCase();
        row.style.display = path.includes(query) ? '' : 'none';
      });

      // Update chart
      chart.data.datasets.forEach(dataset => {
        dataset.data.forEach(point => {
          const matches = point.meta.path.toLowerCase().includes(query);
          point.hidden = !matches && query.length > 0;
        });
      });
      chart.update();
    });
  </script>
</body>
</html>`;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function getScoreClass(score) {
  if (score >= 0.7) return 'score-high';
  if (score >= 0.4) return 'score-medium';
  return 'score-low';
}
