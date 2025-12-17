import { test, expect } from '@playwright/test';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

test.describe('Chart Zoom and Pan (Plotly.js)', () => {
  test.beforeEach(async ({ page }) => {
    const htmlPath = join(__dirname, 'test-chart.html');
    await page.goto(`file://${htmlPath}`);
    // Wait for Plotly to be ready
    await page.waitForFunction(() => window.Plotly !== undefined && document.getElementById('chart')._fullLayout !== undefined);
  });

  test('wheel zoom works', async ({ page }) => {
    const chart = page.locator('#chart');
    const box = await chart.boundingBox();

    // Get initial zoom level
    const initialZoom = await page.locator('#zoom-level').textContent();
    expect(initialZoom).toBe('1.00');

    // Scroll to zoom in on center of chart
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, -100); // Scroll up = zoom in

    await page.waitForTimeout(300);

    // Check zoom level increased
    const newZoom = await page.locator('#zoom-level').textContent();
    const zoomValue = parseFloat(newZoom);
    expect(zoomValue).toBeGreaterThan(1.0);
    console.log(`Wheel zoom: 1.00 -> ${newZoom}`);
  });

  test('wheel zoom on bottom-left corner', async ({ page }) => {
    const chart = page.locator('#chart');
    const box = await chart.boundingBox();

    // Position mouse on bottom-left area of chart (with some padding for axes)
    const targetX = box.x + box.width * 0.25;
    const targetY = box.y + box.height * 0.75;

    await page.mouse.move(targetX, targetY);

    // Zoom in multiple times
    for (let i = 0; i < 3; i++) {
      await page.mouse.wheel(0, -100);
      await page.waitForTimeout(150);
    }

    await page.waitForTimeout(200);

    // Check x-range and y-range are now focused on lower values
    const xRange = await page.locator('#x-range').textContent();
    const yRange = await page.locator('#y-range').textContent();

    console.log(`After zooming bottom-left: X=${xRange}, Y=${yRange}`);

    // X should be biased toward lower values (min near 0)
    const [xMin] = xRange.split(' - ').map(parseFloat);
    expect(xMin).toBeLessThan(0.3);
  });

  test('pan works after zoom', async ({ page }) => {
    const chart = page.locator('#chart');
    const box = await chart.boundingBox();
    const centerX = box.x + box.width / 2;
    const centerY = box.y + box.height / 2;

    // First zoom in significantly
    await page.mouse.move(centerX, centerY);
    for (let i = 0; i < 5; i++) {
      await page.mouse.wheel(0, -100);
      await page.waitForTimeout(100);
    }

    await page.waitForTimeout(300);

    // Get range after zoom
    const xRangeBefore = await page.locator('#x-range').textContent();
    console.log(`Before pan: X=${xRangeBefore}`);

    // Now try to pan by dragging
    await page.mouse.move(centerX, centerY);
    await page.waitForTimeout(100);
    await page.mouse.down({ button: 'left' });
    await page.waitForTimeout(50);

    // Drag to the right
    await page.mouse.move(centerX + 150, centerY, { steps: 20 });

    await page.waitForTimeout(50);
    await page.mouse.up({ button: 'left' });

    await page.waitForTimeout(400);

    // Check pan debug status
    const panDebug = await page.locator('#pan-debug').textContent();
    console.log(`Pan debug: ${panDebug}`);

    // Get range after pan
    const xRangeAfter = await page.locator('#x-range').textContent();
    console.log(`After pan: X=${xRangeAfter}`);

    // The x range should have shifted
    const [minBefore] = xRangeBefore.split(' - ').map(parseFloat);
    const [minAfter] = xRangeAfter.split(' - ').map(parseFloat);

    // Dragging right should decrease the min (panning left in data space)
    expect(minAfter).not.toBe(minBefore);
    console.log(`Pan shifted X min from ${minBefore.toFixed(2)} to ${minAfter.toFixed(2)}`);
  });

  test('reset zoom works', async ({ page }) => {
    const chart = page.locator('#chart');
    const box = await chart.boundingBox();

    // Zoom in
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, -200);
    await page.waitForTimeout(300);

    // Verify zoomed
    let zoom = await page.locator('#zoom-level').textContent();
    expect(parseFloat(zoom)).toBeGreaterThan(1.0);

    // Click reset button
    await page.click('button:has-text("Reset Zoom")');
    await page.waitForTimeout(300);

    // Verify reset
    zoom = await page.locator('#zoom-level').textContent();
    expect(zoom).toBe('1.00');

    const xRange = await page.locator('#x-range').textContent();
    expect(xRange).toBe('0.00 - 1.00');
    console.log('Reset zoom works correctly');
  });
});
