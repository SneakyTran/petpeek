// Ad-hoc code signing for macOS builds that have no Developer ID certificate.
// Without a certificate, electron-builder skips signing. Renaming and re-packing
// Electron then breaks the binary's signature seal, and macOS reports a downloaded
// app as "damaged". An ad-hoc signature (identity "-") fixes the seal, so Gatekeeper
// offers the normal "Open Anyway" path instead.
// With CSC_LINK set (the release workflow), electron-builder signs with the Developer ID
// certificate and notarizes the app, so this hook does nothing.
const { execFileSync } = require('child_process');
const path = require('path');

exports.default = async function adhocSign(context) {
  if (context.electronPlatformName !== 'darwin') return;
  if (process.env.CSC_LINK) {
    console.log('  • CSC_LINK is set: skip ad-hoc signing, electron-builder signs with the certificate');
    return;
  }
  const app = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  console.log(`  • ad-hoc signing ${app}`);
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
  execFileSync('codesign', ['--verify', '--deep', '--strict', '--verbose=2', app], { stdio: 'inherit' });
};
