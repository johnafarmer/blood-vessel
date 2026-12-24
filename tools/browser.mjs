// The browser the pictures and the tests are made with: the machine's own Chrome or Chromium, on the real graphics card.
import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';

export const CARD = ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--enable-gpu'];

export function launch() {
  const executablePath = ['/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => existsSync(p));
  if (!executablePath) throw new Error('No Chrome or Chromium in /usr/bin.');
  return chromium.launch({ executablePath, args: CARD });
}
