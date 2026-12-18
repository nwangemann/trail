import { expect, test } from '@playwright/test';
import { PROJECTS } from '../src/content/projects.ts';
import { PROFILE } from '../src/content/resume.ts';

test('a career stop opens its panel, and Next and Previous step along the street', async ({
  page,
}) => {
  await page.goto('/#/career/hovrtek');
  const panel = page.getByRole('complementary', { name: 'Career stop' });
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText(
    'React Native Associate Developer',
  );
  // Stops are counted in time: this is the third role.
  await expect(panel).toContainText('Stop 3 of 7');
  await expect(panel).toContainText('Hovrtek');

  // Next is the role after this one.
  await panel.getByRole('link', { name: 'Next' }).click();
  await expect(page).toHaveURL(/#\/career\/busyhuman$/);
  await expect(panel).toContainText('Stop 4 of 7');
  await panel.getByRole('link', { name: 'Previous' }).click();
  await expect(page).toHaveURL(/#\/career\/hovrtek$/);

  await panel.getByRole('link', { name: 'Close' }).click();
  await expect(page).toHaveURL(/#\/career$/);
  await expect(panel).toHaveCount(0);
  // Focus goes to the dock, not into the void.
  await expect(
    page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Career' }),
  ).toBeFocused();
});

test('the career ends: no Next at the current role, no Previous at the first stop', async ({
  page,
}) => {
  await page.goto('/#/career/extra-space-lead');
  const panel = page.getByRole('complementary', { name: 'Career stop' });
  await expect(panel).toContainText('Stop 7 of 7');
  await expect(panel.getByRole('link', { name: 'Next' })).toHaveCount(0);
  await expect(panel.getByRole('link', { name: 'Previous' })).toBeVisible();
  await page.goto('/#/career/origins');
  await expect(panel).toContainText('Stop 1 of 7');
  await expect(panel.getByRole('link', { name: 'Previous' })).toHaveCount(0);
});

test('Career in the dock opens the current role, and Close shows the whole street', async ({
  page,
}) => {
  await page.goto('/');
  const dock = page.getByRole('navigation', { name: 'Sections' });
  await dock.getByRole('link', { name: 'Career' }).click();
  await expect(page).toHaveURL(/#\/career\/extra-space-lead$/);
  const panel = page.getByRole('complementary', { name: 'Career stop' });
  await expect(panel.getByRole('heading', { level: 2 })).toContainText('Development Lead');
  await expect(dock.getByRole('link', { name: 'Career' })).toHaveAttribute('aria-current', 'page');
  // The profile's summary introduces the current role's panel, and no other.
  await expect(panel).toContainText(PROFILE.summary);
  await panel.getByRole('link', { name: 'Previous' }).click();
  await expect(panel).toContainText('Stop 6 of 7');
  await expect(panel).not.toContainText(PROFILE.summary);
  await panel.getByRole('link', { name: 'Close' }).click();
  await expect(page).toHaveURL(/#\/career$/);
  await expect(page.getByRole('navigation', { name: 'Career stops' })).toBeVisible();
});

test('opened from the keyboard, the panel takes focus and the arrows still step', async ({
  page,
}) => {
  await page.goto('/#/career');
  // The keys listen once the page has started: the status line shows that it has.
  await expect(page.getByRole('status')).toHaveText(/^Career: all 7 stops/);
  // Back from the overview opens the current role.
  await page.keyboard.press('ArrowLeft');
  const heading = page
    .getByRole('complementary', { name: 'Career stop' })
    .getByRole('heading', { level: 2 });
  await expect(heading).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(page).toHaveURL(/#\/career\/extra-space-engineer$/);
  await expect(heading).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/#\/career$/);
  await expect(
    page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Career' }),
  ).toBeFocused();
});

test(
  'the panel is a sheet above the dock on a phone and a side panel on a wide window',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/#/career/busyhuman');
    const panel = page.getByRole('complementary', { name: 'Career stop' });
    const dock = page.getByRole('navigation', { name: 'Sections' });
    const sheet = (await panel.boundingBox())!;
    const dockBox = (await dock.boundingBox())!;
    expect(sheet.width).toBe(375);
    expect(sheet.y + sheet.height).toBeLessThanOrEqual(dockBox.y);
    // It starts where the camera expects it: 45% of the window from the bottom.
    expect(sheet.y).toBeCloseTo(812 * 0.55, 0);

    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(panel).toHaveCSS('width', '420px');
    const side = (await panel.boundingBox())!;
    expect(side.x + side.width).toBe(1280);

    // Scrolling the panel's text does not step along the street.
    await panel.getByRole('group').hover();
    await page.mouse.wheel(0, 600);
    await expect(page).toHaveURL(/#\/career\/busyhuman$/);
  },
);

test('the career overview lists every stop, and each entry opens its stop', async ({ page }) => {
  await page.goto('/#/career');
  const timeline = page.getByRole('navigation', { name: 'Career stops' });
  await expect(timeline.getByRole('link')).toHaveCount(7);
  // The current role first, the oldest last.
  await expect(timeline.getByRole('link').first()).toContainText('Development Lead');
  await expect(timeline.getByRole('link').last()).toContainText('Student');
  await timeline.getByRole('link', { name: /Web Developer/ }).click();
  await expect(page).toHaveURL(/#\/career\/busyhuman$/);
  // The legend belongs to the overview only.
  await expect(timeline).toHaveCount(0);
});

test('every project panel shows its title, description and the links from the content', async ({
  page,
}) => {
  const panel = page.getByRole('complementary', { name: 'Project' });
  for (const [i, project] of PROJECTS.entries()) {
    await page.goto(`/#/projects/${project.name}`);
    await expect(panel.getByRole('heading', { level: 2 })).toHaveText(project.title);
    await expect(panel).toContainText(`Project ${i + 1} of ${PROJECTS.length}`);
    await expect(panel).toContainText(project.description);
    const repository = panel.getByRole('link', { name: 'Repository' });
    await expect(repository).toHaveAttribute('href', project.url);
    await expect(repository).toHaveAttribute('target', '_blank');
    await expect(repository).toHaveAttribute('rel', 'noopener noreferrer');
    const live = panel.getByRole('link', { name: 'Live page' });
    if (project.homepage) await expect(live).toHaveAttribute('href', project.homepage);
    else await expect(live).toHaveCount(0);
  }
});

test('projects are a circle: Next from the last wagon opens the first', async ({ page }) => {
  const last = PROJECTS[PROJECTS.length - 1]!;
  await page.goto(`/#/projects/${last.name}`);
  const panel = page.getByRole('complementary', { name: 'Project' });
  await panel.getByRole('link', { name: 'Next' }).click();
  await expect(page).toHaveURL(new RegExp(`#/projects/${PROJECTS[0]!.name}$`));
  await expect(panel.getByRole('heading', { level: 2 })).toHaveText(PROJECTS[0]!.title);
});

test('the projects overview lists the six wagons, and each entry opens its project', async ({
  page,
}) => {
  await page.goto('/#/projects');
  const list = page.getByRole('navigation', { name: 'Projects list' });
  await expect(list.getByRole('link')).toHaveCount(PROJECTS.length);
  await list.getByRole('link', { name: PROJECTS[2]!.title }).click();
  await expect(page).toHaveURL(new RegExp(`#/projects/${PROJECTS[2]!.name}$`));
  await expect(list).toHaveCount(0);
});

test('the contact card shows the name and only the public profile links', async ({ page }) => {
  await page.goto('/#/contact');
  const card = page.getByRole('complementary', { name: 'Contact' });
  await expect(card.getByRole('heading', { level: 2 })).toHaveText(PROFILE.name);
  for (const link of PROFILE.links) {
    await expect(card.getByRole('link', { name: link.text })).toHaveAttribute('href', link.href);
  }
  // Close and the two profiles: nothing else to follow, and no way to step.
  await expect(card.getByRole('link')).toHaveCount(PROFILE.links.length + 1);
  await expect(card.getByText('Previous')).toHaveCount(0);
  await expect(card).not.toContainText('@');
  await card.getByRole('link', { name: 'Close' }).click();
  await expect(page).toHaveURL(/#\/$/);
});

test('About opens a dialog that holds the keyboard, and Escape closes it without moving', async ({
  page,
}) => {
  await page.goto('/#/career/hovrtek');
  await expect(page.getByRole('status')).toHaveText(/stop 3 of 7$/);
  const about = page.getByRole('button', { name: 'About' });
  // Opened from the keyboard: focus coming back to the button is for keyboard users, and
  // Safari does not focus a button that is clicked.
  await about.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'About this site' });
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText('three.js');
  await expect(dialog).toContainText('no trackers');
  await expect(dialog.getByRole('link', { name: 'Source on GitHub' })).toHaveAttribute(
    'href',
    'https://github.com/nwangemann/trail',
  );
  // The scene's keys are off while the dialog is open.
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('2');
  await expect(page).toHaveURL(/#\/career\/hovrtek$/);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL(/#\/career\/hovrtek$/);
  await expect(about).toBeFocused();
});

test(
  '? opens the key list, and Escape closes it without moving',
  { tag: '@desktop' },
  async ({ page }) => {
    await page.goto('/#/projects');
    await expect(page.getByRole('status')).toHaveText(/^Projects/);
    await page.keyboard.press('?');
    const keys = page.getByRole('dialog', { name: 'Keys' });
    await expect(keys).toBeVisible();
    await expect(keys).toContainText('back in time to the role before');
    await page.keyboard.press('Escape');
    await expect(keys).toBeHidden();
    await expect(page).toHaveURL(/#\/projects$/);
    // The button opens the same list.
    await page.getByRole('button', { name: 'Keys' }).click();
    await expect(keys).toBeVisible();
  },
);

test('the first-visit hint shows at home and goes at the first move', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  // A touch screen gets the touch wording, and moves with the dock.
  const hint = page.getByText(
    isMobile
      ? 'Tap a place in the valley, or swipe up to begin'
      : 'Click a place in the valley, or scroll down to begin',
  );
  // It comes in with the words, 2.8 s into the opening shot, which starts at the scene's first
  // frame: on a machine without a GPU that is well past the usual five seconds.
  await expect(hint).toBeVisible({ timeout: 30_000 });
  const dock = page.getByRole('navigation', { name: 'Sections' });
  if (isMobile) await dock.getByRole('link', { name: 'Career' }).tap();
  else await page.keyboard.press('2');
  await expect(hint).toBeHidden();
  if (isMobile) await dock.getByRole('link', { name: 'Home' }).tap();
  else await page.keyboard.press('1');
  await expect(page).toHaveURL(/#\/$/);
  await page.waitForTimeout(800);
  await expect(hint).toBeHidden();
});

test('a link to a place opens without the hint', async ({ page }) => {
  await page.goto('/#/career');
  await expect(page.getByRole('status')).toHaveText(/^Career/);
  await expect(page.getByText('Use the dock or the arrow keys')).toHaveCount(0);
});
