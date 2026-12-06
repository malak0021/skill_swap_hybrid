const express = require('express');
const cors = require('cors');

const authRoutes = require('./modules/auth/auth.routes');
const skillsRoutes = require('./modules/skills/skills.routes');
const swapsRoutes = require('./modules/swaps/swaps.routes');
const reviewsRoutes = require('./modules/reviews/reviews.routes');
const messagesRoutes = require('./modules/messages/messages.routes');
const notificationsRoutes = require('./modules/notifications/notifications.routes');
const walletRoutes = require('./modules/wallet/wallet.routes');

function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '4mb' }));

  // Health / API root
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', service: 'skill-swap-api' });
  });

  // Domain Modules (aligned with Architecture Module Structure & Uses Views)
  app.use('/api/auth', authRoutes);
  app.use('/api', skillsRoutes);
  app.use('/api/swaps', swapsRoutes);
  app.use('/api/reviews', reviewsRoutes);
  app.use('/api/messages', messagesRoutes);
  app.use('/api/notifications', notificationsRoutes);
  app.use('/api/wallet', walletRoutes);

  // Global error handler
  app.use((err, req, res, next) => {
    if (!err.statusCode) console.error('Unhandled server error:', err);
    res.status(err.statusCode || 500).json({ error: err.message || 'Internal server error.' });
  });

  return app;
}

module.exports = { createApp };
