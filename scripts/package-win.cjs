const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const env = { ...process.env, CSC_IDENTITY_AUTO_DISCOVERY: 'false' };
delete env.ELECTRON_RUN_AS_NODE;

function runStep(cmd, label) {
  console.log(`\n[Build] ${label}...`);
  execSync(cmd, { cwd: rootDir, env, stdio: 'inherit' });
}

// 1. Build Vite production UI
runStep('npm run build', 'Building React + Vite frontend bundle');

// 2. Package standalone Electron directory (release/win-unpacked)
runStep('npx electron-builder --win dir --x64', 'Packaging standalone Electron desktop runtime');

// 3. Locate makensis.exe (from electron-builder cache or system PATH)
const cacheNsis = path.join(
  process.env.LOCALAPPDATA || '',
  'electron-builder',
  'Cache',
  'nsis',
  'nsis-3.0.4.1',
  'Bin',
  'makensis.exe'
);

const makensis = fs.existsSync(cacheNsis) ? `"${cacheNsis}"` : 'makensis';
const nsiScript = path.join(rootDir, 'scripts', 'installer.nsi');

runStep(`${makensis} "${nsiScript}"`, 'Compiling Windows Setup Installer (.exe)');

const outExe = path.join(rootDir, 'release', 'IronPulse-Gym-Pro-Setup-2.0.0.exe');
if (fs.existsSync(outExe)) {
  const mb = (fs.statSync(outExe).size / (1024 * 1024)).toFixed(1);
  console.log(`\n=============================================================`);
  console.log(`  SUCCESS! Commercial Windows Installer Ready (${mb} MB):`);
  console.log(`  ${outExe}`);
  console.log(`=============================================================\n`);
}
