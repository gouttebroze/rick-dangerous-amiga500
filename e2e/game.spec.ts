import { expect, test } from '@playwright/test';

const regions = ['South America', 'Egypt', 'Schwarzendumpf Castle', 'Missile Base'];

test('starts the adventure and responds to movement', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Commencer l’aventure' }).click();
  await expect(page.locator('#overlay')).toBeHidden();
  await expect(page.locator('#hud-level')).toHaveText('South America');
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(350);
  await page.keyboard.up('ArrowRight');
  await expect(page.locator('#hud-gems')).toBeVisible();
  await expect(page.locator('#game-canvas')).toBeVisible();
});

test('offers all four regions', async ({ page }) => {
  for (const region of regions) {
    await page.goto('/');
    await page.getByRole('button', { name: new RegExp(region) }).click();
    await expect(page.locator('#hud-level')).toHaveText(region);
    await expect(page.locator('#overlay')).toBeHidden();
  }
});

test('pauses and resumes', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Commencer l’aventure' }).click();
  await page.locator('#pause-button').click();
  await expect(page.locator('#overlay-title')).toHaveText('PAUSE');
  await page.locator('#overlay-primary').click();
  await expect(page.locator('#overlay')).toBeHidden();
});
