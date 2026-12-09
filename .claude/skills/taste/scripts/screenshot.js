#!/usr/bin/env node
// Screenshot a page at desktop and phone width for a taste critique.
// Usage: node screenshot.js <url-or-file> [out-dir]
// Writes desktop.png (full page, 1440 wide), desktop-fold.png (first screen),
// phone.png (full page, 390 wide) and phone-fold.png, then prints their paths.
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');

(async () => {
  let target = process.argv[2];
  const out = path.resolve(process.argv[3] || '.');
  if (!target) {
    console.error('Usage: node screenshot.js <url-or-file> [out-dir]');
    process.exit(1);
  }
  if (!/^[a-z]+:\/\//i.test(target)) target = 'file://' + path.resolve(target);
  fs.mkdirSync(out, { recursive: true });

  const sizes = [
    { name: 'desktop', width: 1440, height: 900, mobile: false },
    { name: 'phone', width: 390, height: 844, mobile: true },
  ];
  const browser = await chromium.launch();
  try {
    for (const s of sizes) {
      const page = await browser.newPage({
        viewport: { width: s.width, height: s.height },
        deviceScaleFactor: 1,
        isMobile: s.mobile,
        hasTouch: s.mobile,
      });
      await page.goto(target, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
      await page.waitForTimeout(800); // let fonts and entrance animations settle
      const overflow = await page.evaluate(
        (w) => document.documentElement.scrollWidth > w + 1,
        s.width
      );
      const fold = path.join(out, `${s.name}-fold.png`);
      const full = path.join(out, `${s.name}.png`);
      await page.screenshot({ path: fold });
      await page.screenshot({ path: full, fullPage: true });
      console.log(fold);
      console.log(full);
      if (s.mobile && !(await page.$('meta[name="viewport"]')))
        console.log('WARNING: no <meta name="viewport"> tag, so phones show a zoomed-out desktop page');
      if (overflow) console.log(`WARNING: ${s.name} has horizontal overflow (content wider than the screen)`);
      await page.close();
    }
  } finally {
    await browser.close();
  }
})();
