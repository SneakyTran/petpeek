// Ad-hoc code signing for macOS builds.
// Without a paid Apple Developer ID, electron-builder skips signing. Renaming and
// re-packing Electron then breaks the binary's signature seal, and macOS reports a
// downloaded app as "damaged". An ad-hoc signature (identity "-") fixes the seal, so
// Gatekeeper offers the normal "Open Anyway" path instead.
const { execFileSync } = require('child_process');
const path = require('path');

exports.default = async function adhocSign(context) {
  if (context.electronPlatformName !== 'darwin') return;
  const app = path.join(context.appOutDir, `${context.packager.appInfo.productFilename}.app`);
  console.log(`  • ad-hoc signing ${app}`);
  execFileSync('codesign', ['--force', '--deep', '--sign', '-', app], { stdio: 'inherit' });
  execFileSync('codesign', ['--verify', '--deep', '--strict', '--verbose=2', app], { stdio: 'inherit' });
};
