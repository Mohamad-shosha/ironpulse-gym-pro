const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('ironpulseDesktop', {
  isDesktop: true,
  platform: process.platform,
});
