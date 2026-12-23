import { test, expect } from '@playwright/test';

const slider = (page) => page.getByRole('slider');
const gallery = (page) => page.locator('[data-reveal-state]');
const heroShot = (page) => page.locator('.hero-gallery__shot');

async function openHero(page) {
  await page.goto('/');
  await expect(gallery(page)).toHaveAttribute('data-reveal-state', 'camera');
}

async function scrollToProgress(page, progress) {
  await page.evaluate((p) => {
    const track = document.getElementById('hero');
    const top = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top + p * (track.offsetHeight - window.innerHeight));
  }, progress);
  await expect(slider(page)).toHaveAttribute('aria-valuenow', String(Math.round(progress * 100)));
  await page.waitForTimeout(220);
}

test('continuous camera zoom and pan glides smoothly across single hero scene', async ({ page }) => {
  const errors = [];
  const requests = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => requests.push(request.url()));

  await openHero(page);
  await expect(heroShot(page)).toHaveCount(1);
  await expect(page.locator('.hero-gallery__cloth-mesh')).toHaveCount(0);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'wide');

  await scrollToProgress(page, 0.25);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'nose');
  const noseTransform = await heroShot(page).evaluate((el) => getComputedStyle(el).transform);
  expect(noseTransform).not.toBe('none');

  await scrollToProgress(page, 0.52);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'profile');
  const profileTransform = await heroShot(page).evaluate((el) => getComputedStyle(el).transform);
  expect(profileTransform).not.toBe(noseTransform);

  await scrollToProgress(page, 0.76);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'haunch');

  await scrollToProgress(page, 1);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'finale');
  await expect(page.locator('[data-editable="home-hero-unveiled-image"]')).toBeVisible();

  await scrollToProgress(page, 0);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'wide');
  expect(requests.some((url) => url.includes('.mp4'))).toBe(false);
  expect(errors).toEqual([]);
});

test('dragging does not trigger autoplay, and scrolling and keyboard stay synchronized', async ({ page }) => {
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
  await scrollToProgress(page, 0.52);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'profile');
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '52');
  await slider(page).press('End');
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '100');
  await expect(gallery(page)).toHaveAttribute('data-camera', 'finale');
  await slider(page).press('Home');
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '0');
  await slider(page).press('End');
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '100');
});

test('click plays continuous camera tour and reverses smoothly', async ({ page }) => {
  await openHero(page);
  await slider(page).click();
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '100', { timeout: 11000 });
  await slider(page).click();
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '0', { timeout: 11000 });
});

test('portrait layouts preserve the full car and respect reduced motion', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.goto('http://localhost:5173/');
  await expect(gallery(page)).toHaveAttribute('data-reveal-state', 'still');
  await expect(heroShot(page)).toHaveCSS('transform', 'none');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await scrollToProgress(page, 0.52);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'profile');
  await page.setViewportSize({ width: 834, height: 1112 });
  await scrollToProgress(page, 1);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'finale');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await context.close();
});

test('camera travel is gradual and wheel input interrupts it', async ({ page }) => {
  await openHero(page);
  await slider(page).click();
  await expect.poll(async () => Number(await slider(page).getAttribute('aria-valuenow'))).toBeGreaterThan(0);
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
  for (const shot of await heroShot(page).all()) {
    await expect(shot).toHaveCSS('transform', 'none');
  }
});
