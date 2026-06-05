import { input as promptInput } from '@inquirer/prompts';
import { validateLicense, isValidLicenseFormat } from '../lib/license.js';
import { clearTerminal } from '../utils/clear.js';
import { renderSmallLogo } from '../utils/logo.js';
import { c, symbols } from '../lib/colors.js';

export async function activateLicense(keyArg?: string): Promise<void> {
  clearTerminal();
  console.log(renderSmallLogo());
  console.log(c.separator);
  console.log();
  console.log(c.proBold('  ✦ CodeShift Pro Activation'));
  console.log();

  let licenseKey = keyArg?.trim();

  if (!licenseKey) {
    console.log(c.muted('  Enter your license key (format: XXXX-XXXX-XXXX-XXXX)'));
    console.log(c.muted('  Purchase at: codeshift.dev/upgrade'));
    console.log();

    licenseKey = await promptInput({
      message: 'License key:',
      validate: (val) => {
        if (!val.trim()) return 'Please enter a license key';
        if (!isValidLicenseFormat(val.trim().toUpperCase())) {
          return 'Invalid format. Expected: XXXX-XXXX-XXXX-XXXX (letters and numbers)';
        }
        return true;
      },
    });
  } else {
    if (!isValidLicenseFormat(licenseKey.toUpperCase())) {
      console.log(c.errorBold(`  ${symbols.cross} Invalid key format.`));
      console.log(c.error('  Expected format: XXXX-XXXX-XXXX-XXXX'));
      console.log(c.muted('  Purchase at: codeshift.dev/upgrade'));
      process.exit(1);
    }
  }

  console.log();
  console.log(c.muted('  Validating license...'));

  const result = await validateLicense(licenseKey);

  console.log();
  if (result.valid) {
    console.log(c.successBold(`  ${symbols.check} ${result.message}`));
    console.log();
    console.log(c.muted('  Run `codeshift start` to access Pro tracks.'));
  } else {
    console.log(c.errorBold(`  ${symbols.cross} Activation failed`));
    console.log(c.error(`  ${result.message}`));
    console.log();
    console.log(c.muted('  Purchase a license at: codeshift.dev/upgrade'));
  }

  console.log();
}
