import { test, expect } from '@playwright/test';

const webApps = [
  { title: 'Threadline', query: 'thread line', url: 'https://threadline-alpha.web.app/', access: 'Invite-only alpha' },
  { title: 'Drift', query: 'GTA 6', url: 'https://drift-leonida-play-827368.web.app/', access: 'Guest access · Sign in to sync' },
];

// These checks protect explicit content/behavior decisions, not aesthetic quality.
test('personal identity, public links and responsive content remain usable', async ({ page }, info) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('?view=page');
  await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('#hero-title')).toHaveText('Tony Wu.');
  await expect(page.locator('.hero__visual img')).toHaveAttribute('src', './hero-practice-story.webp');
  await expect(page.locator('.hero__copy')).toContainText('aircraft engines to rail networks');
  for (const name of ['Models', 'History', 'Learning']) await expect(page.locator('.desk-links').getByRole('link', { name, exact: true })).toBeVisible();
  const width = info.project.use.viewport!.width;
  if (width >= 375 && width <= 414) {
    const actions = await page.locator('.hero__actions a').evaluateAll(links => links.map(link => link.getBoundingClientRect().top));
    expect(Math.abs(actions[0] - actions[1])).toBeLessThan(1);
  }
  const atlas = page.locator('#world-atlas');
  const modeling = page.locator('#modeling-lab');
  const play = page.locator('#asterfall');
  const prototype = page.getByRole('link', { name: 'SkyTrain: Metro Vancouver', exact: true });
  await expect(prototype).toHaveAttribute('href', 'https://skytrain-metro-vancouver.techiesea.chatgpt.site/');
  await expect(prototype.locator('..')).toContainText('Rough, unfinished prototype');
  await expect(page.locator('.learning-experiments')).not.toContainText('SkyTrain');
  await expect(atlas.getByRole('heading', { name: /World History Atlas/ })).toBeVisible();
  await expect(modeling.getByRole('heading', { name: 'Modeling Lab', exact: true })).toBeVisible();
  await expect(play.getByRole('heading', { name: 'Asterfall: The Last Relay', exact: true })).toBeVisible();
  await expect(atlas.getByRole('link', { name: 'Explore World Atlas', exact: true })).toHaveAttribute('href', 'https://world-history-atlas-guide.web.app/');
  await expect(modeling.getByRole('link', { name: 'Open Modeling Lab', exact: true })).toHaveAttribute('href', 'https://modeling-lab.web.app/');
  await expect(play.getByRole('link', { name: 'Play Asterfall', exact: true })).toHaveAttribute('href', 'https://asterfall.web.app/#classic');
  await expect(page.getByRole('link', { name: 'Play Breakwater', exact: true }).first()).toHaveAttribute('href', 'https://asterfall.web.app/');
  await expect(page.getByRole('link', { name: 'Play Signal Floor', exact: true })).toHaveAttribute('href', 'https://asterfall.web.app/signal-floor/');
  for (const [name, slug] of [['Railway Anatomy', 'railway-anatomy'], ['Engine Anatomy', 'engine-anatomy']]) {
    const entry = page.locator(`#${slug}`);
    await expect(entry.getByRole('link', { name: `Explore ${name}`, exact: true })).toHaveAttribute('href', `https://${slug}.web.app/`);
    const image = entry.locator('img');
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate(element => (element as HTMLImageElement).complete && (element as HTMLImageElement).naturalWidth > 0)).toBe(true);
  }
  await expect(page.locator('.about-identity')).toContainText('P.Eng (ON, BC), MIRSE, PMP, CSEP');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  if (['375-no-preference', '1440-no-preference'].includes(info.project.name)) {
    for (const image of await page.locator('main img').all()) {
      if (!await image.isVisible()) continue;
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate(element => (element as HTMLImageElement).complete && (element as HTMLImageElement).naturalWidth > 0)).toBe(true);
    }
    const prefix = info.project.name.startsWith('375') ? 'phone' : 'desktop';
    await page.evaluate(() => scrollTo({ top: 0, behavior: 'instant' }));
    await page.evaluate(() => Promise.all(document.getAnimations().map(animation => animation.finished.catch(() => {}))));
    await page.screenshot({ path: info.outputPath(`${prefix}-home.png`), animations: 'disabled' });
    await page.screenshot({ path: info.outputPath(`${prefix}-full-page.png`), animations: 'disabled', fullPage: true });
    for (const [id, label] of [['work', 'projects'], ['playground', 'playground'], ['about', 'about'], ['writing', 'writing']]) {
      await page.evaluate(target => {
        const element = document.getElementById(target)!;
        const margin = parseFloat(getComputedStyle(element).scrollMarginTop);
        scrollTo({ top: element.getBoundingClientRect().top + scrollY - margin, behavior: 'instant' });
      }, id);
      await page.screenshot({ path: info.outputPath(`${prefix}-${label}.png`), animations: 'disabled' });
    }
  }
  expect(errors).toEqual([]);
});

test('the personal page and project explanations remain usable without JavaScript', async ({ browser, baseURL }, info) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport });
  const page = await context.newPage();
  try {
    await page.goto(baseURL!);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tony Wu.');
    await expect(page.getByRole('link', { name: /See what I’m building/ })).toHaveAttribute('href', '#work');
    await page.locator('.release-notes summary').click();
    for (const { title, url, access } of webApps) {
      const id = title.toLowerCase();
      const update = page.locator('.release-notes li').filter({ has: page.getByRole('link', { name: title, exact: true }) });
      await expect(update).toContainText(access);
      await expect(update.getByRole('link', { name: 'Open ' + title })).toHaveAttribute('href', url);
      await page.getByRole('link', { name: title, exact: true }).click();
      await expect(page).toHaveURL(new RegExp('#' + id + '$'));
      const entry = page.locator('#' + id);
      await expect(entry.getByRole('heading', { name: title })).toBeInViewport();
      await expect(entry).toContainText(access);
      await expect(entry.getByRole('link', { name: 'Open ' + title })).toHaveAttribute('href', url);
      await entry.locator('summary').click();
      await expect(entry.locator('details p')).toBeVisible();
    }
    await page.locator('#world-atlas summary').click();
    await expect(page.locator('#world-atlas')).toContainText('Jiangshan');
    await expect(page.getByRole('link', { name: 'Project source and credits', exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'View full screenshot: World History Atlas', exact: true })).toHaveAttribute('href', './project-previews/world-history-atlas-vermilion-2026-11-01.webp');
    await page.locator('#experience > summary').click();
    await expect(page.locator('#experience')).toContainText('Professional Engineer');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  } finally { await context.close(); }
});

test('December projects, search and motion controls are usable in Explorer', async ({ page }, info) => {
  await page.goto('?view=explorer');
  const home = page.getByRole('navigation', { name: 'Explore Tony OS' });
  await expect(home.getByRole('button')).toHaveCount(6);
  await expect(page.locator('[data-home] a[href*="skytrain-metro-vancouver"]')).toHaveCount(0);
  const train = page.locator('.os-rail svg.os-train');
  await expect(train).toBeVisible();
  if (info.project.name.endsWith('-reduce')) {
    await expect(train).toHaveCSS('animation-name', 'none');
    await expect(page.getByRole('button', { name: 'Pause scene' })).toBeHidden();
  } else {
    await page.getByRole('button', { name: 'Pause scene' }).click();
    await expect(train).toHaveCSS('animation-play-state', 'paused');
    await page.getByRole('button', { name: 'Play scene' }).click();
    await expect(train).toHaveCSS('animation-play-state', 'running');
  }
  await page.getByRole('button', { name: 'What’s new' }).click();
  const updates = page.getByRole('region', { name: 'What’s new' });
  await expect(updates.getByRole('heading', { level: 3 })).toHaveCount(9);
  await expect(updates).not.toContainText('SkyTrain');
  await updates.getByRole('button', { name: 'About Breakwater' }).click();
  const projects = page.getByRole('region', { name: 'Projects', exact: true });
  await expect(projects.getByRole('heading', { name: 'Breakwater' })).toBeVisible();
  await page.goBack();
  await expect(updates.getByRole('heading', { level: 2 })).toBeFocused();
  await page.getByRole('banner').getByRole('button', { name: 'Back to Home' }).click();
  await page.getByRole('button', { name: 'Search apps and projects' }).click();
  const search = page.getByRole('dialog');
  await search.getByRole('searchbox').fill('普天之下');
  await search.getByRole('button', { name: /World History Atlas/ }).click();
  await expect(projects.getByRole('heading', { name: /World History Atlas/ })).toBeVisible();
  const preview = projects.getByRole('link', { name: 'View full screenshot: World History Atlas' });
  await expect(preview.locator('.os-symbol')).toHaveCSS('width', '15px');
  await preview.click();
  await expect(page.getByRole('dialog').getByRole('heading')).toHaveText('World History Atlas');
});

test('web apps show access requirements and direct links in updates and project details', async ({ page }) => {
  for (const { title, query, url, access } of webApps) {
    await page.goto('?view=explorer&app=updates');
    const updates = page.getByRole('region', { name: 'What’s new' });
    const update = updates.locator('section').filter({ has: page.getByRole('heading', { name: title, exact: true }) });
    await expect(update).toContainText(access);
    const link = update.getByRole('link', { name: 'Open ' + title });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute('href', url);
    await expect(link).toHaveAttribute('target', '_blank');
    await updates.getByRole('button', { name: 'About ' + title }).click();
    const detail = page.locator('.os-project-detail');
    await expect(detail.getByRole('heading', { name: title })).toBeVisible();
    await expect(detail).toContainText(access);
    await expect(detail.getByRole('link', { name: 'Open ' + title })).toHaveAttribute('href', url);
    await expect.poll(() => detail.locator('.os-project-cover').evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    await page.goto('?view=explorer');
    await page.getByRole('button', { name: 'Search apps and projects' }).click();
    const search = page.getByRole('dialog');
    await search.getByRole('searchbox').fill(query);
    await search.getByRole('button', { name: new RegExp(title) }).click();
    await expect(page).toHaveURL(new RegExp('project=' + title.toLowerCase() + '$'));
    await expect(detail.getByRole('heading', { name: title })).toBeVisible();
  }
});

test('SkyTrain stays accessible as an unfinished prototype', async ({ page }) => {
  await page.goto('?view=explorer&app=projects&project=skytrain-metro-vancouver');
  const projects = page.getByRole('region', { name: 'Projects', exact: true });
  await expect(projects.getByRole('heading', { name: 'SkyTrain: Metro Vancouver' })).toBeVisible();
  await expect(projects.getByText('Rough, unfinished prototype', { exact: true })).toBeVisible();
  const game = 'https://skytrain-metro-vancouver.techiesea.chatgpt.site/';
  await expect(projects.getByRole('link', { name: /Try the prototype/ })).toHaveAttribute('href', game);
  await expect(projects.getByRole('link', { name: /Network atlas/ })).toHaveAttribute('href', game + 'atlas.html');
  await expect(projects.getByRole('link', { name: /Data sources/ })).toHaveAttribute('href', game + 'credits.html');
});
