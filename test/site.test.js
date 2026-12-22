import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatReelTimecode, getStickySectionProgress } from '../src/utils/scrollProgress.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

function walkFiles(dirPath, extFilter) {
  const results = [];
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full, extFilter));
    } else if (!extFilter || entry.name.endsWith(extFilter)) {
      results.push(full);
    }
  }
  return results;
}

describe('scrollProgress utilities', () => {
  it('formats normalized reel progress into HH:MM:FF timecodes with clamping', () => {
    assert.equal(formatReelTimecode(0), '00:00:00');
    assert.equal(formatReelTimecode(-0.25), '00:00:00');
    assert.equal(formatReelTimecode(0.5), '00:10:00');
    assert.equal(formatReelTimecode(1), '00:20:00');
    assert.equal(formatReelTimecode(2), '00:20:00');
  });

  it('computes clamped 0..1 sticky progress across mock viewport geometry', () => {
    const originalWindow = globalThis.window;
    globalThis.window = { innerHeight: 900 };

    try {
      const makeMockEl = (top, offsetHeight) => ({
        offsetHeight,
        getBoundingClientRect: () => ({ top }),
      });

      assert.equal(getStickySectionProgress(null), 0);
      assert.equal(getStickySectionProgress(makeMockEl(200, 2700)), 0);
      assert.equal(getStickySectionProgress(makeMockEl(-900, 2700)), 0.5);
      assert.equal(getStickySectionProgress(makeMockEl(-1800, 2700)), 1);
      assert.equal(getStickySectionProgress(makeMockEl(-2400, 2700)), 1);
      assert.equal(getStickySectionProgress(makeMockEl(-100, 900)), 0);
    } finally {
      globalThis.window = originalWindow;
    }
  });
});

describe('editable markers and asset integrity', () => {
  const jsxFiles = walkFiles(path.join(ROOT_DIR, 'src'), '.jsx');

  it('uses unique literal data-editable IDs across all JSX components', () => {
    const seen = new Map();
    const dynamicMarkers = [];

    for (const file of jsxFiles) {
      const rel = path.relative(ROOT_DIR, file);
      const source = fs.readFileSync(file, 'utf8');

      // Ensure no dynamic data-editable={...} expressions exist
      const dynMatches = source.match(/data-editable=\{/g);
      if (dynMatches) {
        dynamicMarkers.push(rel);
      }

      for (const match of source.matchAll(/data-editable="([^"]+)"/g)) {
        const id = match[1];
        assert.ok(
          !seen.has(id),
          `Duplicate data-editable="${id}" found in ${rel} and ${seen.get(id)}`
        );
        seen.set(id, rel);
      }
    }

    assert.deepEqual(dynamicMarkers, []);
    assert.ok(seen.size >= 100, `Expected comprehensive editable coverage, found ${seen.size}`);
  });

  it('references only existing .webp photos and .svg logos under public/images', () => {
    const imageRefs = [];
    for (const file of jsxFiles) {
      const rel = path.relative(ROOT_DIR, file);
      const source = fs.readFileSync(file, 'utf8');
      for (const match of source.matchAll(/src="([^"]+)"/g)) {
        imageRefs.push({ file: rel, src: match[1] });
      }
    }

    assert.ok(imageRefs.length > 0, 'Expected image src attributes in JSX');
    for (const { file, src } of imageRefs) {
      const diskPath = path.join(ROOT_DIR, 'public', src.replace(/^\//, ''));
      assert.ok(fs.existsSync(diskPath), `Missing asset ${src} referenced by ${file}`);
      if (src.includes('logo')) {
        assert.ok(src.endsWith('.svg'), `Logo ${src} in ${file} must be an .svg file`);
      } else {
        assert.ok(src.endsWith('.webp'), `Photo ${src} in ${file} must be a .webp file`);
      }
    }
  });
});

describe('semantic theme tokens and section structure', () => {
  it('keeps all color literals centralized in src/styles/index.css', () => {
    const indexCss = fs.readFileSync(path.join(ROOT_DIR, 'src/styles/index.css'), 'utf8');
    for (const token of [
      '--color-background',
      '--color-surface',
      '--color-surface-alt',
      '--color-text',
      '--color-accent',
      '--color-highlight',
      '--color-border',
    ]) {
      assert.ok(indexCss.includes(token), `Missing semantic token ${token} in index.css`);
    }

    const srcFiles = [
      ...walkFiles(path.join(ROOT_DIR, 'src'), '.css'),
      ...walkFiles(path.join(ROOT_DIR, 'src'), '.jsx'),
      ...walkFiles(path.join(ROOT_DIR, 'src'), '.js'),
    ].filter((f) => path.basename(f) !== 'index.css');

    for (const file of srcFiles) {
      const content = fs.readFileSync(file, 'utf8');
      const literals = content.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]+\)/g);
      assert.equal(
        literals,
        null,
        `Found hardcoded color literal(s) in ${path.relative(ROOT_DIR, file)}: ${literals}`
      );
    }
  });

  it('provides expected section anchors and accessible controls', () => {
    const homePage = fs.readFileSync(path.join(ROOT_DIR, 'src/pages/HomePage.jsx'), 'utf8');
    for (const section of [
      'HeroSection',
      'DesignSection',
      'SpecificationSection',
      'AtelierSection',
      'ViewingSection',
    ]) {
      assert.ok(homePage.includes(section), `HomePage missing ${section}`);
    }

    const hero = fs.readFileSync(path.join(ROOT_DIR, 'src/sections/home/HeroSection.jsx'), 'utf8');
    assert.ok(hero.includes('role="slider"'), 'Hero drag handle should expose role="slider"');
    assert.ok(hero.includes('M 54 24 Q 76 46 64 80'), 'Hero arc should sit on the right side');

    const viewing = fs.readFileSync(
      path.join(ROOT_DIR, 'src/sections/home/ViewingSection.jsx'),
      'utf8'
    );
    assert.ok(viewing.includes('htmlFor="viewing-name"'));
    assert.ok(viewing.includes('htmlFor="viewing-email"'));
    assert.ok(viewing.includes('htmlFor="viewing-notes"'));
  });
});
