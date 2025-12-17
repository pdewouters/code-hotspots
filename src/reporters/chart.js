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

  // Prepare data for Plotly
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
  <script src="https://cdn.jsdelivr.net/npm/plotly.js@2.35.3/dist/plotly.min.js"></script>
  <style>
    :root {
      /* Light mode (Solarized Light inspired) - default */
      --bg-primary: #fdf6e3;
      --bg-secondary: #eee8d5;
      --bg-tertiary: #e0dac7;
      --text-primary: #657b83;
      --text-secondary: #93a1a1;
      --text-emphasis: #073642;
      --border-color: #d0c9b8;
      --accent-color: #268bd2;
      --grid-color: #d0c9b8;
      --shadow-color: rgba(0, 0, 0, 0.1);
    }

    [data-theme="dark"] {
      --bg-primary: #0f172a;
      --bg-secondary: #1e293b;
      --bg-tertiary: #334155;
      --text-primary: #e2e8f0;
      --text-secondary: #94a3b8;
      --text-emphasis: #f8fafc;
      --border-color: #334155;
      --accent-color: #3b82f6;
      --grid-color: #334155;
      --shadow-color: rgba(0, 0, 0, 0.3);
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      background: var(--bg-primary);
      color: var(--text-primary);
      min-height: 100vh;
      padding: 20px;
    }

    .container {
      max-width: 1400px;
      margin: 0 auto;
    }

    header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 24px;
    }

    .header-content {
      flex: 1;
    }

    h1 {
      font-size: 24px;
      font-weight: 600;
      margin-bottom: 8px;
      color: var(--text-emphasis);
    }

    .metadata {
      font-size: 14px;
      color: var(--text-secondary);
    }

    .theme-toggle {
      padding: 8px 16px;
      background: var(--bg-secondary);
      border: 1px solid var(--border-color);
      border-radius: 8px;
      color: var(--text-primary);
      cursor: pointer;
      font-size: 13px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .theme-toggle:hover {
      background: var(--bg-tertiary);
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
      border: 1px solid var(--border-color);
      border-radius: 8px;
      background: var(--bg-secondary);
      color: var(--text-primary);
      font-size: 14px;
    }

    .search-box input:focus {
      outline: none;
      border-color: var(--accent-color);
    }

    .stats {
      display: flex;
      gap: 20px;
      font-size: 14px;
    }

    .stat {
      padding: 8px 16px;
      background: var(--bg-secondary);
      border-radius: 8px;
    }

    .stat-value {
      font-weight: 600;
      color: var(--text-emphasis);
    }

    .chart-container {
      position: relative;
      background: var(--bg-secondary);
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 24px;
    }

    #chart {
      width: 100%;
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
      background: var(--bg-secondary);
      border-radius: 12px;
      overflow: hidden;
    }

    .table-header {
      padding: 16px 20px;
      border-bottom: 1px solid var(--border-color);
      font-weight: 600;
      color: var(--text-emphasis);
    }

    table {
      width: 100%;
      border-collapse: collapse;
    }

    th, td {
      padding: 12px 20px;
      text-align: left;
      border-bottom: 1px solid var(--border-color);
    }

    th {
      background: var(--bg-primary);
      font-weight: 500;
      font-size: 13px;
      color: var(--text-secondary);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    td {
      font-size: 14px;
    }

    tr:hover {
      background: var(--bg-tertiary);
    }

    .file-path {
      font-family: 'SF Mono', Monaco, 'Courier New', monospace;
      font-size: 13px;
      cursor: pointer;
    }

    .file-path:hover {
      color: var(--accent-color);
    }

    .quadrant-badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 500;
    }

    .copied-toast {
      position: fixed;
      bottom: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: #859900;
      color: #fff;
      padding: 10px 20px;
      border-radius: 8px;
      font-size: 14px;
      opacity: 0;
      transition: opacity 0.3s;
      z-index: 1000;
    }

    .copied-toast.show {
      opacity: 1;
    }

    .reset-zoom {
      padding: 8px 16px;
      background: var(--bg-tertiary);
      border: none;
      border-radius: 8px;
      color: var(--text-primary);
      cursor: pointer;
      font-size: 13px;
    }

    .reset-zoom:hover {
      background: var(--border-color);
    }

    .chart-hint {
      font-size: 12px;
      color: var(--text-secondary);
      margin-top: 8px;
      text-align: center;
    }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="header-content">
        <h1>Code Hotspots Analysis</h1>
        <div class="metadata">
          <span>Repository: ${escapeHtml(metadata.repository)}</span> |
          <span>Time range: ${escapeHtml(metadata.timeRange)}</span> |
          <span>Analyzed: ${new Date(metadata.analyzedAt).toLocaleString()}</span>
        </div>
      </div>
      <button class="theme-toggle" onclick="toggleTheme()" title="Toggle dark/light mode">
        <span id="theme-icon">&#9790;</span>
        <span id="theme-label">Dark</span>
      </button>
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
      <div id="chart"></div>
      <div class="chart-hint">Scroll to zoom | Drag to pan | Double-click to reset | Click point to copy path</div>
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

  <div class="copied-toast" id="copied-toast">Path copied to clipboard!</div>

  <script>
    const chartData = ${JSON.stringify(chartData)};
    const thresholds = ${JSON.stringify(thresholds)};
    const churnMedian = thresholds.churnMedian || 0.5;
    const complexityMedian = thresholds.complexityMedian || 0.5;

    // Group data by quadrant
    const quadrantGroups = {};
    chartData.forEach(point => {
      const key = point.quadrant;
      if (!quadrantGroups[key]) {
        quadrantGroups[key] = { x: [], y: [], text: [], customdata: [], color: point.color };
      }
      quadrantGroups[key].x.push(point.x);
      quadrantGroups[key].y.push(point.y);
      quadrantGroups[key].text.push(point.path);
      quadrantGroups[key].customdata.push(point);
    });

    // Create traces for each quadrant
    const traces = Object.entries(quadrantGroups).map(([name, group]) => ({
      x: group.x,
      y: group.y,
      text: group.text,
      customdata: group.customdata,
      type: 'scatter',
      mode: 'markers',
      name: name,
      marker: {
        color: group.color,
        size: 10,
        opacity: 0.8,
        line: { color: group.color, width: 1 }
      },
      hovertemplate: '<b>%{text}</b><br>' +
        'Churn: %{customdata.churn}<br>' +
        'Complexity: %{customdata.complexity:.2f}<br>' +
        'LOC: %{customdata.loc}<br>' +
        'Score: %{customdata.hotspotScore:.2f}<br>' +
        'Quadrant: %{customdata.quadrant}<extra></extra>'
    }));

    function getThemeColors() {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      return {
        paper: isDark ? '#1e293b' : '#eee8d5',
        plot: isDark ? '#1e293b' : '#eee8d5',
        text: isDark ? '#94a3b8' : '#657b83',
        grid: isDark ? '#334155' : '#d0c9b8',
        line: isDark ? '#475569' : '#b8b0a0',
      };
    }

    function getLayout() {
      const colors = getThemeColors();
      return {
        xaxis: {
          title: 'Churn (Change Frequency)',
          range: [0, 1],
          gridcolor: colors.grid,
          tickcolor: colors.text,
          tickfont: { color: colors.text },
          titlefont: { color: colors.text },
          zeroline: false,
        },
        yaxis: {
          title: 'Complexity',
          range: [0, 1],
          gridcolor: colors.grid,
          tickcolor: colors.text,
          tickfont: { color: colors.text },
          titlefont: { color: colors.text },
          zeroline: false,
        },
        paper_bgcolor: colors.paper,
        plot_bgcolor: colors.plot,
        showlegend: false,
        hovermode: 'closest',
        dragmode: 'pan',
        shapes: [
          // Bottom-left quadrant (green)
          { type: 'rect', x0: 0, x1: churnMedian, y0: 0, y1: complexityMedian,
            fillcolor: 'rgba(34, 197, 94, 0.06)', line: { width: 0 }, layer: 'below' },
          // Top-left quadrant (yellow)
          { type: 'rect', x0: 0, x1: churnMedian, y0: complexityMedian, y1: 1,
            fillcolor: 'rgba(234, 179, 8, 0.06)', line: { width: 0 }, layer: 'below' },
          // Bottom-right quadrant (orange)
          { type: 'rect', x0: churnMedian, x1: 1, y0: 0, y1: complexityMedian,
            fillcolor: 'rgba(249, 115, 22, 0.06)', line: { width: 0 }, layer: 'below' },
          // Top-right quadrant (red)
          { type: 'rect', x0: churnMedian, x1: 1, y0: complexityMedian, y1: 1,
            fillcolor: 'rgba(239, 68, 68, 0.06)', line: { width: 0 }, layer: 'below' },
          // Vertical threshold line
          { type: 'line', x0: churnMedian, x1: churnMedian, y0: 0, y1: 1,
            line: { color: colors.line, width: 1, dash: 'dash' } },
          // Horizontal threshold line
          { type: 'line', x0: 0, x1: 1, y0: complexityMedian, y1: complexityMedian,
            line: { color: colors.line, width: 1, dash: 'dash' } },
        ],
        margin: { l: 60, r: 30, t: 30, b: 60 },
      };
    }

    const config = {
      scrollZoom: true,
      displayModeBar: true,
      modeBarButtonsToRemove: ['select2d', 'lasso2d', 'autoScale2d'],
      displaylogo: false,
      responsive: true,
    };

    // Create the plot
    Plotly.newPlot('chart', traces, getLayout(), config);

    // Handle click to copy path
    document.getElementById('chart').on('plotly_click', function(data) {
      if (data.points.length > 0) {
        const point = data.points[0];
        copyPath(point.customdata.path);
      }
    });

    function resetZoom() {
      Plotly.relayout('chart', {
        'xaxis.range': [0, 1],
        'yaxis.range': [0, 1]
      });
    }

    function toggleTheme() {
      const html = document.documentElement;
      const currentTheme = html.getAttribute('data-theme');

      if (currentTheme === 'dark') {
        html.removeAttribute('data-theme');
        document.getElementById('theme-icon').innerHTML = '&#9790;';
        document.getElementById('theme-label').textContent = 'Dark';
      } else {
        html.setAttribute('data-theme', 'dark');
        document.getElementById('theme-icon').innerHTML = '&#9788;';
        document.getElementById('theme-label').textContent = 'Light';
      }

      // Update chart colors
      Plotly.relayout('chart', getLayout());
    }

    function copyPath(path) {
      navigator.clipboard.writeText(path).then(() => {
        const toast = document.getElementById('copied-toast');
        toast.classList.add('show');
        setTimeout(() => toast.classList.remove('show'), 2000);
      });
    }

    // Filter functionality
    let allTraces = traces;
    document.getElementById('filter').addEventListener('input', function(e) {
      const query = e.target.value.toLowerCase();
      const rows = document.querySelectorAll('#files-tbody tr');

      rows.forEach(row => {
        const path = row.dataset.path.toLowerCase();
        row.style.display = path.includes(query) ? '' : 'none';
      });

      // Update chart - filter points
      if (query.length === 0) {
        Plotly.react('chart', allTraces, getLayout(), config);
      } else {
        const filteredTraces = allTraces.map(trace => {
          const indices = trace.text
            .map((t, i) => t.toLowerCase().includes(query) ? i : -1)
            .filter(i => i !== -1);
          return {
            ...trace,
            x: indices.map(i => trace.x[i]),
            y: indices.map(i => trace.y[i]),
            text: indices.map(i => trace.text[i]),
            customdata: indices.map(i => trace.customdata[i]),
          };
        });
        Plotly.react('chart', filteredTraces, getLayout(), config);
      }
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
