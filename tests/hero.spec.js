import { test, expect } from '@playwright/test';

const slider = (page) => page.getByRole('slider');
const gallery = (page) => page.locator('[data-reveal-state]');

async function openHero(page) {
  await page.goto('/');
  await expect(gallery(page)).toHaveAttribute('data-reveal-state', 'mesh');
}

async function scrollToProgress(page, progress) {
  await page.evaluate((p) => {
    const track = document.getElementById('hero');
    const top = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top + p * (track.offsetHeight - window.innerHeight));
  }, progress);
  await expect(slider(page)).toHaveAttribute('aria-valuenow', String(Math.round(progress * 100)));
  await page.waitForTimeout(180);
}

test('cloth lifts across the car, then presents three angles with reversible scrolling', async ({ page }) => {
  const errors = [];
  const requests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => requests.push(request.url()));
  await openHero(page);
  await page.screenshot({ path: 'test-results/hero-covered-desktop.png' });
  await scrollToProgress(page, 0.15);
  await page.screenshot({ path: 'test-results/hero-lifting-desktop.png' });
  await scrollToProgress(page, 0.3);
  await page.screenshot({ path: 'test-results/hero-billow-desktop.png' });
  await scrollToProgress(page, 0.47);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'rear');
  await page.screenshot({ path: 'test-results/hero-rear-desktop.png' });
  await scrollToProgress(page, 0.67);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'side');
  await page.screenshot({ path: 'test-results/hero-side-desktop.png' });
  await scrollToProgress(page, 1);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'front');
  await page.screenshot({ path: 'test-results/hero-front-desktop.png' });
  await scrollToProgress(page, 0);
  await expect(page.locator('.hero-gallery__fabric')).toBeVisible();
  expect(requests.some((url) => url.includes('.mp4'))).toBe(false);
  expect(errors).toEqual([]);
});

test('dragging does not trigger autoplay, and keyboard and angle selectors stay synchronized', async ({ page }) => {
  await openHero(page);
  const bounds = await slider(page).boundingBox();
  await page.mouse.move(bounds.x + 9, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(bounds.x + 190, bounds.y + 150, { steps: 15 });
  await page.mouse.up();
  await page.waitForTimeout(900);
  const progress = Number(await slider(page).getAttribute('aria-valuenow'));
  await page.waitForTimeout(600);
  expect(Number(await slider(page).getAttribute('aria-valuenow'))).toBe(progress);
  expect(progress).toBeGreaterThan(20);
  expect(progress).toBeLessThan(75);
  await page.getByRole('button', { name: 'SIDE PROFILE' }).click();
  await expect(gallery(page)).toHaveAttribute('data-camera', 'side');
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '67');
  await page.getByRole('button', { name: /FRONT/ }).click();
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '100');
  await expect(gallery(page)).toHaveAttribute('data-camera', 'front');
  await slider(page).press('Home');
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '0');
  await slider(page).press('End');
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '100');
});

test('click plays the reveal and replays backwards without overlay interception', async ({ page }) => {
  await openHero(page);
  await slider(page).click();
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '100', { timeout: 11000 });
  await slider(page).click();
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '0', { timeout: 11000 });
});

test('portrait layouts preserve the full car and respect reduced motion', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.goto('http://localhost:5173/');
  await expect(gallery(page)).toHaveAttribute('data-reveal-state', 'still');
  await expect(page.locator('.hero-gallery__cloth-mesh')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/hero-mobile.png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'SIDE PROFILE' }).tap();
  await expect(gallery(page)).toHaveAttribute('data-camera', 'side');
  await page.screenshot({ path: 'test-results/hero-mobile-side.png' });
  await page.setViewportSize({ width: 834, height: 1112 });
  await page.getByRole('button', { name: /FRONT/ }).tap();
  await expect(gallery(page)).toHaveAttribute('data-camera', 'front');
  await page.screenshot({ path: 'test-results/hero-tablet.png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await context.close();
});

test('texture replacement and WebGL context loss retain usable native media', async ({ page }) => {
  await openHero(page);
  const cloth = page.locator('[data-editable="home-hero-cloth-image"]');
  await cloth.evaluate((image) => { image.src = '/images/hero-cloth-overlay.webp'; });
  await expect.poll(() => cloth.evaluate((image) => image.complete && image.naturalWidth > 0)).toBe(true);
  await scrollToProgress(page, 0.15);
  await expect(cloth).toHaveAttribute('src', '/images/hero-cloth-overlay.webp');
  await page.locator('.hero-gallery__cloth-mesh').dispatchEvent('webglcontextlost');
  await expect(gallery(page)).toHaveAttribute('data-reveal-state', 'fallback');
  await expect(cloth).toHaveCSS('opacity', '1');
  await slider(page).press('End');
  await expect(gallery(page)).toHaveAttribute('data-camera', 'front');
  await expect(page.locator('[data-editable="home-hero-unveiled-image"]')).toBeVisible();
});

test('camera travel is gradual and wheel input interrupts it', async ({ page }) => {
  await openHero(page);
  await page.getByRole('button', { name: /FRONT/ }).click();
  await page.waitForTimeout(700);
  const duringTravel = Number(await slider(page).getAttribute('aria-valuenow'));
  expect(duringTravel).toBeGreaterThan(0);
  expect(duringTravel).toBeLessThan(65);

  await page.mouse.wheel(0, -250);
  await page.waitForTimeout(900);
  const stopped = Number(await slider(page).getAttribute('aria-valuenow'));
  await page.waitForTimeout(1800);
  expect(Number(await slider(page).getAttribute('aria-valuenow'))).toBe(stopped);
  expect(stopped).toBeLessThan(65);

  await slider(page).press('Space');
  await expect.poll(async () => Number(await slider(page).getAttribute('aria-valuenow'))).toBeGreaterThan(stopped + 5);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(gallery(page)).toHaveAttribute('data-reveal-state', 'still');
  await expect(page.locator('.hero-gallery__cloth-mesh')).toHaveCount(0);
  for (const shot of await page.locator('.hero-gallery__shot').all()) {
    await expect(shot).toHaveCSS('transform', 'none');
  }
});
