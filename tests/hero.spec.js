import { test, expect } from '@playwright/test';

const slider = (page) => page.getByRole('slider');
const gallery = (page) => page.locator('[data-reveal-state]');
const shotImg = (page) => page.locator('[data-editable="home-hero-unveiled-image"]');
const canvas = (page) => page.locator('.hero-gallery__canvas');

async function openHero(page) {
  await page.goto('/');
  await expect(gallery(page)).toHaveAttribute('data-reveal-state', 'camera');
  await expect(gallery(page)).toHaveAttribute('data-camera-engine', 'webgl', { timeout: 20000 });
}

const reading = async (page, name) => Number(await gallery(page).getAttribute(`data-camera-${name}`));

async function scrollToProgress(page, progress) {
  await page.evaluate((p) => {
    const track = document.getElementById('hero');
    const top = track.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + p * (track.offsetHeight - window.innerHeight), behavior: 'instant' });
  }, progress);
  await expect(slider(page)).toHaveAttribute('aria-valuenow', String(Math.round(progress * 100)));
  await page.waitForTimeout(420);
}

test('one camera move shows the same car throughout and reverses', async ({ page }) => {
  const errors = [];
  const images = new Set();
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => {
    expect(request.url()).not.toContain('.mp4');
    if (/hero-|orbit|camera\//.test(request.url()) && request.resourceType() === 'image') {
      images.add(new URL(request.url()).pathname);
    }
  });
  const frame = () => canvas(page).evaluate((el) => el.toDataURL('image/png'));

  await openHero(page);
  await expect(canvas(page)).toBeVisible();
  const openingFrame = await frame();
  const heroImages = [...images].sort();
  expect(heroImages).toEqual([
    '/images/camera/bumper.webp',
    '/images/camera/details.webp',
    '/images/camera/glass.webp',
    '/images/camera/skin-fl.webp',
    '/images/camera/skin-front.webp',
    '/images/camera/skin-rear.webp',
    '/images/camera/skin-side.webp',
    '/images/camera/travertine.webp',
    '/images/hero-start-wide.webp',
  ]);

  const frames = [openingFrame];
  for (const [progress, phase] of [
    [0.22, 'approach'],
    [0.5, 'flank'],
    [0.7, 'quarter'],
    [0.86, 'tail'],
    [1, 'pullback'],
  ]) {
    await scrollToProgress(page, progress);
    await expect(gallery(page)).toHaveAttribute('data-camera', phase);
    frames.push(await frame());
    await page.screenshot({ path: `.tmp/camera-${progress}.png` });
  }
  expect(await reading(page, 'angle')).toBeGreaterThan(140); // behind the car
  expect(new Set(frames).size).toBe(frames.length);
  expect([...images].filter((url) => url.includes('orbit'))).toEqual([]);

  await scrollToProgress(page, 0);
  await expect.poll(async () => (await frame()) === openingFrame).toBe(true);
  expect(errors).toEqual([]);
});

test('the photograph stays visible if the car model fails to load', async ({ page }) => {
  await page.route('**/models/solare-gt.bin', (route) => route.abort());
  await page.goto('/');
  await expect(shotImg(page)).toBeVisible();
  await expect(gallery(page)).toHaveAttribute('data-camera-engine', 'css');
  await expect(page.locator('.hero-gallery__shot')).toHaveCSS('opacity', '1');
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
  await scrollToProgress(page, 0.55);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'flank');
  await slider(page).press('End');
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '100');
  await expect(gallery(page)).toHaveAttribute('data-camera', 'pullback');
  await slider(page).press('Home');
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '0');
  await expect(gallery(page)).toHaveAttribute('data-camera', 'wide');
});

test('dragging moves the banner and not the page, and scrolling carries on from there', async ({ page }) => {
  await openHero(page);
  const scrollY = () => page.evaluate(() => window.scrollY);
  const value = async () => Number(await slider(page).getAttribute('aria-valuenow'));
  for (const start of [0, 0.3]) {
    await scrollToProgress(page, start);
    const before = await scrollY();
    await page.evaluate(() => {
      window.scrollCount = 0;
      window.addEventListener('scroll', () => (window.scrollCount += 1));
    });
    const bounds = await slider(page).boundingBox();
    const [x, y] = [bounds.x + 9, bounds.y + bounds.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 90, { steps: 8 });
    await page.mouse.wheel(0, 300); // ignored while the handle is held
    await page.mouse.move(x, y + 170, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(900);
    expect(await value()).toBeGreaterThan(start * 100 + 20);
    expect(await scrollY()).toBe(before);
    expect(await page.evaluate(() => window.scrollCount)).toBe(0);

    const dragged = await value();
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(1200);
    const onward = await value();
    expect(onward).toBeGreaterThan(dragged);
    expect(onward).toBeLessThan(dragged + 8);
    const expected = await page.evaluate(() => {
      const track = document.getElementById('hero');
      return (window.scrollY / (track.offsetHeight - window.innerHeight)) * 100;
    });
    expect(Math.abs(expected - onward)).toBeLessThanOrEqual(1);
  }

  // From the end of the tour, a menu link still goes straight to its section.
  await slider(page).press('End');
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '100');
  await page.locator('#hero a[href="#design"]').click();
  await expect.poll(() => page.evaluate(() => Math.abs(document.getElementById('design').getBoundingClientRect().top))).toBeLessThan(3);
});

test('click plays the whole camera tour and reverses smoothly', async ({ page }) => {
  test.setTimeout(60000);
  await openHero(page);
  await slider(page).click();
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '100', { timeout: 21000 });
  await slider(page).click();
  await expect(slider(page)).toHaveAttribute('aria-valuenow', '0', { timeout: 21000 });
});

test('portrait layouts preserve the full car and respect reduced motion', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  await page.goto('/');
  await expect(gallery(page)).toHaveAttribute('data-reveal-state', 'still');
  await expect(gallery(page)).toHaveAttribute('data-camera-engine', 'still');
  await expect(shotImg(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await scrollToProgress(page, 0.35);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'approach');
  await scrollToProgress(page, 0.9);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'tail');
  await page.setViewportSize({ width: 834, height: 1112 });
  await page.waitForTimeout(150);
  await scrollToProgress(page, 1);
  await expect(gallery(page)).toHaveAttribute('data-camera', 'pullback');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await context.close();
});

test('portrait layout shows the full car with ambient backdrop', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openHero(page);
  await scrollToProgress(page, 0.35);
  await page.screenshot({ path: '.tmp/camera-mobile-front.png' });
  await scrollToProgress(page, 0.8);
  await page.screenshot({ path: '.tmp/camera-mobile-rear.png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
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
});

test('dragging orbits the camera, Ctrl + wheel zooms, and scrolling returns to the path', async ({ page }) => {
  await openHero(page);
  const frame = () => canvas(page).evaluate((el) => el.toDataURL('image/png'));
  await page.waitForTimeout(400);
  const still = await frame();
  await page.waitForTimeout(900);
  expect(await frame()).toBe(still); // nothing moves by itself

  const drag = async (dx) => {
    await page.mouse.move(640 - dx / 2, 520);
    await page.mouse.down();
    await page.mouse.move(640 + dx / 2, 520, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(1200);
  };
  const start = await reading(page, 'angle');
  await drag(-500);
  expect(await reading(page, 'angle')).toBeGreaterThan(start + 40);
  expect(await slider(page).getAttribute('aria-valuenow')).toBe('0');
  await drag(500);
  expect(Math.abs((await reading(page, 'angle')) - start)).toBeLessThanOrEqual(1);

  const far = await reading(page, 'distance');
  await page.keyboard.down('Control');
  await page.mouse.wheel(0, -120);
  await page.mouse.wheel(0, -120);
  await page.keyboard.up('Control');
  await expect.poll(() => reading(page, 'distance')).toBeLessThan(far - 0.5);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);

  await scrollToProgress(page, 1);
  await expect.poll(() => reading(page, 'angle')).toBe(206);
  await expect.poll(() => reading(page, 'distance')).toBe(6.3);
});

test('touch drag orbits and pinch zooms', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await openHero(page);
  const client = await context.newCDPSession(page);
  const touch = (type, points) =>
    client.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });

  const angle = await reading(page, 'angle');
  await touch('touchStart', [[300, 520]]);
  for (let x = 280; x >= 120; x -= 20) await touch('touchMove', [[x, 520]]);
  await touch('touchEnd', []);
  await expect.poll(() => reading(page, 'angle')).toBeGreaterThan(angle + 30);

  await page.waitForTimeout(700);
  const distance = await reading(page, 'distance');
  await touch('touchStart', [[170, 520], [220, 520]]);
  for (let d = 10; d <= 90; d += 10) await touch('touchMove', [[170 - d, 520], [220 + d, 520]]);
  await touch('touchEnd', []);
  await expect.poll(() => reading(page, 'distance')).toBeLessThan(distance - 0.5);

  // A finger on the handle runs the tour and leaves the page alone; a swipe then scrolls on from there.
  const bounds = await slider(page).boundingBox();
  const [x, y] = [bounds.x + 9, bounds.y + bounds.height / 2];
  await touch('touchStart', [[x, y]]);
  for (let d = 15; d <= 180; d += 15) await touch('touchMove', [[x, y + d]]);
  await touch('touchEnd', []);
  await page.waitForTimeout(900);
  const dragged = Number(await slider(page).getAttribute('aria-valuenow'));
  expect(dragged).toBeGreaterThan(20);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await touch('touchStart', [[60, 700]]);
  for (let d = 15; d <= 150; d += 15) await touch('touchMove', [[60, 700 - d]]);
  await touch('touchEnd', []);
  await page.waitForTimeout(1200);
  const onward = Number(await slider(page).getAttribute('aria-valuenow'));
  expect(onward).toBeGreaterThan(dragged);
  expect(onward).toBeLessThan(dragged + 20);
  await context.close();
});

for (const [name, viewport] of [['desktop', { width: 1280, height: 756 }], ['phone', { width: 390, height: 844 }]]) {
  test(`refreshing on ${name} shows the opening angle at once, with no jump to the 3D view`, async ({ page }) => {
    await page.setViewportSize(viewport);
    let release;
    const held = new Promise((resolve) => (release = resolve));
    await page.route('**/models/solare-gt.bin', async (route) => {
      await held;
      await route.continue();
    });
    const shot = async () => {
      const data = (await page.screenshot({ animations: 'disabled' })).toString('base64');
      return page.evaluate(async (png) => {
        const image = new Image();
        image.src = `data:image/png;base64,${png}`;
        await image.decode();
        const small = document.createElement('canvas');
        small.width = 96;
        small.height = 96;
        const context = small.getContext('2d');
        context.drawImage(image, 0, 0, 96, 96);
        return [...context.getImageData(0, 0, 96, 96).data];
      }, data);
    };
    await page.goto('/');
    await expect.poll(() => shotImg(page).evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
    await expect(gallery(page)).toHaveAttribute('data-camera-engine', 'css');
    await page.waitForTimeout(500);
    const loading = await shot();
    release();
    await expect(gallery(page)).toHaveAttribute('data-camera-engine', 'webgl', { timeout: 20000 });
    await page.waitForTimeout(700);
    const ready = await shot();
    const difference = loading.reduce((sum, value, i) => sum + Math.abs(value - ready[i]), 0) / loading.length;
    expect(difference).toBeLessThan(3);
  });
}

test('refreshing part-way down does not flash the opening angle', async ({ page }) => {
  await page.route('**/models/solare-gt.bin', () => {}); // still loading
  await page.goto('/');
  await scrollToProgress(page, 0.5);
  await expect(page.locator('.hero-gallery__shot')).toHaveCSS('opacity', '0');
});
