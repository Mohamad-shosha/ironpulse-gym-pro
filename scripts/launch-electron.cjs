const { spawn } = require('child_process');
const path = require('path');

// Always clear ELECTRON_RUN_AS_NODE so Electron opens as a GUI app even when launched from IDE terminals
const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;

const electronBin = require('electron');
const args = ['.', ...process.argv.slice(2)];

const child = spawn(electronBin, args, {
  cwd: path.resolve(__dirname, '..'),
  env,
  stdio: 'inherit',
  windowsHide: false,
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
