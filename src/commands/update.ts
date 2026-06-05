import got from 'got';
import { c, symbols } from '../lib/colors.js';
import { renderSmallLogo } from '../utils/logo.js';
import { clearTerminal } from '../utils/clear.js';

const REGISTRY_URL = 'https://registry.npmjs.org/codeshift-learn/latest';

interface NpmInfo {
  version: string;
  description: string;
}

export async function checkForUpdates(currentVersion: string): Promise<void> {
  clearTerminal();
  console.log(renderSmallLogo());
  console.log(c.separator);
  console.log();
  console.log(c.bold('  Checking for updates...'));
  console.log();

  try {
    const info = await got(REGISTRY_URL, { timeout: { request: 8000 } }).json<NpmInfo>();
    const latest = info.version;

    if (latest === currentVersion) {
      console.log(c.success(`  ${symbols.check} You're up to date! (v${currentVersion})`));
    } else {
      console.log(c.warning(`  ${symbols.warning} Update available: v${currentVersion} → v${latest}`));
      console.log();
      console.log(c.white('  Run: ') + c.bold('npm install -g codeshift-learn'));
    }
  } catch {
    console.log(c.muted(`  Could not check for updates. You're running v${currentVersion}.`));
  }

  console.log();
}
