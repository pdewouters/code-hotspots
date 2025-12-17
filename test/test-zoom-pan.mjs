import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

async function testZoomPan() {
  console.log('Launching browser...');
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();

  const htmlPath = join(__dirname, 'test-chart.html');
  console.log(`Loading: file://${htmlPath}`);
  await page.goto(`file://${htmlPath}`);

  // Wait for chart to be ready
  await page.waitForFunction(() => window.chart !== undefined);
  console.log('Chart loaded\n');

  const canvas = page.locator('#chart');
  const box = await canvas.boundingBox();

  // Test 1: Wheel zoom
  console.log('=== Test 1: Wheel Zoom ===');
  let zoom = await page.locator('#zoom-level').textContent();
  console.log(`Initial zoom: ${zoom}`);

  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, -100);
  await page.waitForTimeout(300);

  zoom = await page.locator('#zoom-level').textContent();
  console.log(`After wheel zoom: ${zoom}`);
  console.log(`Result: ${parseFloat(zoom) > 1.0 ? 'PASS' : 'FAIL'}\n`);

  // Reset
  await page.click('button:has-text("Reset Zoom")');
  await page.waitForTimeout(200);

  // Test 2: Zoom on bottom-left
  console.log('=== Test 2: Zoom on Bottom-Left ===');
  const targetX = box.x + box.width * 0.25;
  const targetY = box.y + box.height * 0.75;

  await page.mouse.move(targetX, targetY);
  for (let i = 0; i < 5; i++) {
    await page.mouse.wheel(0, -80);
    await page.waitForTimeout(100);
  }
  await page.waitForTimeout(300);

  const xRange = await page.locator('#x-range').textContent();
  const yRange = await page.locator('#y-range').textContent();
  console.log(`X range: ${xRange}`);
  console.log(`Y range: ${yRange}`);

  const [xMin, xMax] = xRange.split(' - ').map(parseFloat);
  const [yMin, yMax] = yRange.split(' - ').map(parseFloat);
  const zoomedIn = xMax - xMin < 0.8;
  const focusedOnLowerX = xMin < 0.3 && xMax < 0.7;
  console.log(`Result: ${zoomedIn ? 'PASS (zoomed)' : 'FAIL (not zoomed)'}`);
  console.log(`Focus on lower values: ${focusedOnLowerX ? 'YES' : 'NO'}\n`);

  // Test 3: Pan after zoom
  console.log('=== Test 3: Pan After Zoom ===');
  const xRangeBefore = await page.locator('#x-range').textContent();
  console.log(`Before pan: X=${xRangeBefore}`);

  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;

  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  await page.mouse.move(centerX + 150, centerY, { steps: 20 });
  await page.mouse.up();
  await page.waitForTimeout(300);

  const xRangeAfter = await page.locator('#x-range').textContent();
  console.log(`After pan: X=${xRangeAfter}`);

  const [minBefore] = xRangeBefore.split(' - ').map(parseFloat);
  const [minAfter] = xRangeAfter.split(' - ').map(parseFloat);
  const panWorked = Math.abs(minAfter - minBefore) > 0.01;
  console.log(`Result: ${panWorked ? 'PASS (panned)' : 'FAIL (no pan)'}\n`);

  // Test 4: Reset zoom
  console.log('=== Test 4: Reset Zoom ===');
  await page.click('button:has-text("Reset Zoom")');
  await page.waitForTimeout(300);

  zoom = await page.locator('#zoom-level').textContent();
  const finalXRange = await page.locator('#x-range').textContent();
  console.log(`After reset: zoom=${zoom}, X=${finalXRange}`);
  console.log(`Result: ${zoom === '1.00' && finalXRange === '0.00 - 1.00' ? 'PASS' : 'FAIL'}\n`);

  console.log('=== Summary ===');
  console.log('Keeping browser open for manual testing...');
  console.log('Press Ctrl+C to close.');

  // Keep browser open for manual testing
  await page.waitForTimeout(60000);
  await browser.close();
}

testZoomPan().catch(console.error);
