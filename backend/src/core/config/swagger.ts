import path from 'path';
import { fileURLToPath } from 'url';
import swaggerJsdoc from 'swagger-jsdoc';
import { env } from '../env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..', '..');

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Meeting App API',
      version: '1.0.0',
      description: 'Enterprise API documentation for the Multi-Tenant Meeting App backend',
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}/api/v1`,
        description: 'Development server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        Plan: {
          type: 'object',
          required: ['name', 'display_name'],
          properties: {
            id: { type: 'integer', readOnly: true },
            name: { type: 'string', description: 'Internal identifier (e.g., pro)' },
            display_name: { type: 'string', description: 'UI display name' },
            max_participants: { type: 'integer' },
            max_concurrent_meetings: { type: 'integer' },
            max_breakout_rooms: { type: 'integer' },
            recording_enabled: { type: 'boolean' },
            messaging_enabled: { type: 'boolean' },
            screen_share_enabled: { type: 'boolean' },
            guest_access_enabled: { type: 'boolean' },
            price_tier: { type: 'string' },
            features: { type: 'object', description: 'Additional dynamic feature flags' },
            total_users_limit: { type: 'integer' },
            session_time_limit_mins: { type: 'integer' },
            grace_period_secs: { type: 'integer', description: 'Grace period in seconds before auto-ending after host leaves' },
            created_at: { type: 'string', format: 'date-time', readOnly: true },
            updated_at: { type: 'string', format: 'date-time', readOnly: true },
          },
        },
        User: {
          type: 'object',
          properties: {
            id: { type: 'integer', readOnly: true },
            email: { type: 'string', format: 'email' },
            name: { type: 'string' },
            role: { type: 'string', enum: ['member', 'host', 'tenant_admin', 'superadmin'] },
            tenant_id: { type: 'integer', description: 'Organization ID' },
            is_active: { type: 'boolean' },
            created_at: { type: 'string', format: 'date-time', readOnly: true },
            updated_at: { type: 'string', format: 'date-time', readOnly: true },
          },
        },
        Tenant: {
          type: 'object',
          properties: {
            id: { type: 'integer', readOnly: true },
            name: { type: 'string' },
            slug: { type: 'string', description: 'Unique organization URL identifier' },
            plan_id: { type: 'integer' },
            region: { type: 'string' },
            is_active: { type: 'boolean' },
            settings: { type: 'object' },
            created_at: { type: 'string', format: 'date-time', readOnly: true },
            updated_at: { type: 'string', format: 'date-time', readOnly: true },
          },
        },
        Meeting: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', readOnly: true },
            title: { type: 'string' },
            description: { type: 'string' },
            host_id: { type: 'integer' },
            start_time: { type: 'string', format: 'date-time' },
            end_time: { type: 'string', format: 'date-time' },
            status: { type: 'string', enum: ['scheduled', 'live', 'ended', 'cancelled'] },
            tenant_id: { type: 'integer' },
            created_at: { type: 'string', format: 'date-time', readOnly: true },
          },
        },
        Participant: {
          type: 'object',
          properties: {
            id: { type: 'integer', readOnly: true },
            meeting_id: { type: 'string', format: 'uuid' },
            user_id: { type: 'integer' },
            name: { type: 'string' },
            email: { type: 'string', format: 'email' },
            role: { type: 'string', enum: ['host', 'co_host', 'participant'] },
            is_co_host: { type: 'boolean' },
            breakout_room_id: { type: 'string', format: 'uuid', nullable: true },
            joined_at: { type: 'string', format: 'date-time', readOnly: true },
            left_at: { type: 'string', format: 'date-time', nullable: true },
          },
        },
        BreakoutRoom: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', readOnly: true },
            parent_meeting_id: { type: 'string', format: 'uuid' },
            title: { type: 'string' },
            room_index: { type: 'integer' },
            status: { type: 'string', enum: ['pending', 'active', 'ended'] },
            created_at: { type: 'string', format: 'date-time', readOnly: true },
          },
        },
        Channel: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', readOnly: true },
            tenant_id: { type: 'integer' },
            name: { type: 'string' },
            description: { type: 'string' },
            type: { type: 'string', enum: ['tenant_wide', 'context', 'private'] },
            is_archived: { type: 'boolean' },
            created_by: { type: 'integer' },
            created_at: { type: 'string', format: 'date-time', readOnly: true },
          },
        },
        ChannelMessage: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', readOnly: true },
            channel_id: { type: 'string', format: 'uuid' },
            sender_id: { type: 'integer' },
            content: { type: 'string' },
            type: { type: 'string', enum: ['text', 'file', 'meeting_link', 'system'] },
            parent_id: { type: 'string', format: 'uuid', nullable: true },
            metadata: { type: 'object' },
            is_deleted: { type: 'boolean' },
            created_at: { type: 'string', format: 'date-time', readOnly: true },
          },
        },
        Recording: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', readOnly: true },
            meeting_id: { type: 'string', format: 'uuid' },
            storage_path: { type: 'string' },
            duration_seconds: { type: 'integer', nullable: true },
            size_bytes: { type: 'integer', nullable: true },
            status: { type: 'string', enum: ['processing', 'ready', 'error', 'deleted'] },
            created_at: { type: 'string', format: 'date-time', readOnly: true },
          },
        },
        Annotation: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', readOnly: true },
            meeting_id: { type: 'string', format: 'uuid' },
            user_id: { type: 'integer' },
            payload: { type: 'object', description: 'JSON drawing/whiteboard data' },
            created_at: { type: 'string', format: 'date-time', readOnly: true },
          },
        },
        MeetingFeature: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid', readOnly: true },
            meeting_id: { type: 'string', format: 'uuid' },
            feature_key: { type: 'string' },
            is_enabled: { type: 'boolean' },
            settings: { type: 'object' },
            created_at: { type: 'string', format: 'date-time', readOnly: true },
          },
        },
        ApiResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
            data: { type: 'object' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string' },
          },
        },
        AuthResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                token: { type: 'string' },
                user: { $ref: '#/components/schemas/User' },
              },
            },
          },
        },
        TenantAuthResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string' },
            data: {
              type: 'object',
              properties: {
                token: { type: 'string' },
                tenant: { $ref: '#/components/schemas/Tenant' },
                user: { $ref: '#/components/schemas/User' },
              },
            },
          },
        },
        AuditLog: {
          type: 'object',
          properties: {
            id: { type: 'integer', readOnly: true },
            user_id: { type: 'integer', nullable: true },
            tenant_id: { type: 'integer', nullable: true },
            action: { type: 'string', description: 'EVENT_TYPE (e.g. USER_LOGIN, TENANT_CREATED)' },
            metadata: { type: 'object', description: 'Contextual JSON payload' },
            ip_address: { type: 'string' },
            user_agent: { type: 'string' },
            created_at: { type: 'string', format: 'date-time', readOnly: true },
          },
        },
        RetentionPolicy: {
          type: 'object',
          properties: {
            id: { type: 'integer', readOnly: true },
            policy_name: { type: 'string' },
            entity_type: { type: 'string', enum: ['meeting', 'message', 'recording', 'audit_log'] },
            duration_days: { type: 'integer' },
            is_active: { type: 'boolean' },
            updated_at: { type: 'string', format: 'date-time', readOnly: true },
          },
        },
        AnalyticsStats: {
          type: 'object',
          properties: {
            total_tenants: { type: 'integer' },
            total_users: { type: 'integer' },
            active_meetings: { type: 'integer' },
            total_meetings: { type: 'integer' },
          },
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: [
    path.join(rootDir, 'routes', '**', '*.{ts,js}'),
    path.join(rootDir, 'controllers', '**', '*.{ts,js}'),
  ],
};

export const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;
