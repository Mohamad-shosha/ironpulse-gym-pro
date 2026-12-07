import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initDatabase, saveDatabaseSync } from './db/database.js';
import { seedIfEmpty } from './db/seed.js';

import authRoutes from './routes/auth.js';
import dashboardRoutes from './routes/dashboard.js';
import membersRoutes from './routes/members.js';
import plansRoutes from './routes/plans.js';
import checkinRoutes from './routes/checkin.js';
import daypassesRoutes from './routes/daypasses.js';
import classesRoutes from './routes/classes.js';
import ptRoutes from './routes/pt.js';
import inbodyRoutes from './routes/inbody.js';
import posRoutes from './routes/pos.js';
import staffRoutes from './routes/staff.js';
import financeRoutes from './routes/finance.js';
import equipmentRoutes from './routes/equipment.js';
import settingsRoutes from './routes/settings.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.GYM_PORT || 4545);
const HOST = process.env.GYM_HOST || '0.0.0.0';

export async function startServer() {
  await initDatabase();
  seedIfEmpty();

  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '12mb' }));

  // Health endpoint
  app.get('/api/health', (req, res) => {
    res.json({ ok: true, app: 'IronPulse Gym Pro', version: '2.0.0' });
  });

  // API Modules
  app.use('/api/auth', authRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/members', membersRoutes);
  app.use('/api/plans', plansRoutes);
  app.use('/api/checkin', checkinRoutes);
  app.use('/api/daypasses', daypassesRoutes);
  app.use('/api/classes', classesRoutes);
  app.use('/api/pt', ptRoutes);
  app.use('/api/inbody', inbodyRoutes);
  app.use('/api/pos', posRoutes);
  app.use('/api/staff', staffRoutes);
  app.use('/api/finance', financeRoutes);
  app.use('/api/equipment', equipmentRoutes);
  app.use('/api/settings', settingsRoutes);

  // Serve built production React bundle when available (Desktop & LAN mode!)
  const distDir = path.resolve(__dirname, '../dist');
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Error handler
  app.use((err, req, res, next) => {
    console.error('[API Error]', err);
    res.status(500).json({ error: err.message || 'Internal Server Error' });
  });

  return new Promise((resolve, reject) => {
    let currentPort = PORT;

    const tryListen = (portToTry) => {
      const server = app.listen(portToTry, HOST, () => {
        console.log(`[IronPulse Server] Running at http://127.0.0.1:${portToTry} (LAN enabled on 0.0.0.0:${portToTry})`);
        server.actualPort = portToTry;
        resolve(server);
      });

      server.on('error', (err) => {
        if (err.code === 'EADDRINUSE' && portToTry < PORT + 20) {
          console.warn(`[IronPulse Server] Port ${portToTry} in use, trying ${portToTry + 1}...`);
          tryListen(portToTry + 1);
        } else {
          reject(err);
        }
      });
    };

    tryListen(currentPort);

    process.on('SIGINT', () => {
      saveDatabaseSync();
      process.exit(0);
    });
    process.on('SIGTERM', () => {
      saveDatabaseSync();
      process.exit(0);
    });
  });
}

// Run directly when executed via `node server/index.js`
const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  startServer().catch((err) => {
    console.error('[Fatal]', err);
    process.exit(1);
  });
}
