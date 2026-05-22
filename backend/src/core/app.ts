import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './env.js';
import swaggerUi from 'swagger-ui-express';
import swaggerSpec from './config/swagger.js';
import errorHandler from '../shared/errors/error-handler.middleware.js';
import logger from '../shared/utils/logger.js';
import authRoutes from '../routes/auth.routes.js';
import planRoutes from '../routes/plan.routes.js';
import userRoutes from '../routes/user.routes.js';
import meetingRoutes from '../routes/meeting.routes.js';
import breakoutRoutes from '../routes/breakout.routes.js';
import recordingRoutes from '../routes/recording.routes.js';
import annotationRoutes from '../routes/annotation.routes.js';
import featureRoutes from '../routes/feature.routes.js';
import messagingRoutes from '../routes/messaging.routes.js';
import tenantRoutes from '../routes/tenant.routes.js';
import notificationRoutes from '../routes/notification.routes.js';
import retentionRoutes from '../routes/retention.routes.js';
import analyticsRoutes from '../routes/analytics.routes.js';
import searchRoutes from '../routes/search.routes.js';
import paymentRoutes from '../routes/payment.routes.js';

const app = express();

// Standard middleware
app.use(helmet());
app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(
  morgan(env.NODE_ENV === 'development' ? 'dev' : 'combined', {
    stream: { write: (msg) => logger.http(msg.trim()) },
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
app.get('/swagger', (_req, res) => res.redirect('/api-docs'));

// API Routes (v1)
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/plans', planRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/meetings', meetingRoutes);
app.use('/api/v1/breakout', breakoutRoutes);
app.use('/api/v1/recordings', recordingRoutes);
app.use('/api/v1/annotations', annotationRoutes);
app.use('/api/v1/features', featureRoutes);
app.use('/api/v1/messaging', messagingRoutes);
app.use('/api/v1/tenants', tenantRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/retention', retentionRoutes);
app.use('/api/v1/analytics', analyticsRoutes);
app.use('/api/v1/search', searchRoutes);
app.use('/api/v1/payments', paymentRoutes);

// 404 handler
app.use((_req, res) => {
  res.status(404).json({ success: false, message: 'Route not found', statusCode: 404 });
});

// Global Error Handler
app.use(errorHandler);

export default app;
// Triggering Swagger refresh

