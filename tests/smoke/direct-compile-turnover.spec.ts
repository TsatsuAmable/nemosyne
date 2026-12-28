import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { NemosynePackageManager } from '../../src/session/NemosynePackage.ts';

for (const changeQuestion of [false, true]) {
  test(`held Rust reply after ${changeQuestion ? 'switching questions' : 'unchanged intent'}`, async ({ page }) => {
    // Delay delivery only. The real Worker still registers the dataset, runs
    // the Rust producer and returns the original, unmodified binding.
    await page.addInitScript(() => {
      const NativeWorker = window.Worker;
      window.Worker = class extends NativeWorker {
        constructor(url: string | URL, options?: WorkerOptions) {
          super(url, options);
          const hold = (event: MessageEvent) => {
            const reply = event.data;
            if (reply?.type !== 'RESULT' || !reply.result?.requestId?.startsWith('adirect-') ||
                !reply.result.value) return;
            this.removeEventListener('message', hold, true);
            event.stopImmediatePropagation();
            document.documentElement.dataset.directHeld = 'true';
            window.addEventListener('release-direct', () => {
              this.dispatchEvent(new MessageEvent('message', { data: reply }));
            }, { once: true });
          };
          this.addEventListener('message', hold, true);
        }
      };
    });
    await page.goto('/');
    await expect(page.locator('#status-message')).toHaveText('Ready');
    await page.locator('#action-load-sample').click();
    await expect(page.locator('#status-message')).toContainText('Loaded', { timeout: 15_000 });
    await page.locator('#investigation-notice').fill('A distribution');
    await page.locator('#investigation-notice-save').click();
    const ask = async (question: string) => {
      await page.locator('#investigation-question').fill(question);
      await page.locator('#investigation-question-save').click();
      await expect(page.locator('#investigation-evidence')).toContainText(question);
    };
    await ask('Question A?');
    await page.locator('#desktop-review-recovery-rail summary').click();
    await page.locator('#review-direct-compile').click();
    await expect(page.locator('html')).toHaveAttribute('data-direct-held', 'true', { timeout: 15_000 });
    if (changeQuestion) await ask('Question B?');
    await page.evaluate(() => window.dispatchEvent(new Event('release-direct')));
    const status = page.locator('#review-direct-action-state');
    await expect(status).toContainText(/compilation (ready|refused|discarded)/i);
    const critique = page.locator('#review-direct-critique');
    if ((await critique.getAttribute('disabled')) === null) {
      await page.locator('#review-direct-note').fill('Check the grouping.');
      await critique.click();
      await expect(status).toContainText('Attributable critique recorded');
    }
    await expect(page.locator('#review-direct-critique-id option')).toHaveCount(changeQuestion ? 0 : 1);
    if (!changeQuestion) return;
    await expect(status).toContainText(/compilation (refused|discarded)/i);
    await expect(critique).toHaveAttribute('disabled', '');
    await expect(page.locator('#review-direct-prefer')).toHaveAttribute('disabled', '');
    await expect(page.locator('#review-direct-target option')).toHaveCount(0);
    const downloading = page.waitForEvent('download');
    await page.locator('#continuity-export-package').click();
    const path = await (await downloading).path();
    const saved = NemosynePackageManager.unpack(new Uint8Array(await readFile(path!)));
    expect(saved.directDistributionBytes).toBeUndefined();
    expect(saved.manifest.directDistributionDigest).toBeUndefined();
  });
}
