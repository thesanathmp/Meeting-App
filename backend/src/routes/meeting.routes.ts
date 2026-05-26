import { Router } from 'express';
import { authenticate } from '../middlewares/auth.middleware.js';
import * as meetingController from '../controllers/meeting.controller.js';

const router = Router();

/**
 * @openapi
 * tags:
 *   - name: Meetings
 *     description: Comprehensive meeting lifecycle management including scheduling, participant coordination, and session termination.
 */

// --- PUBLIC GUEST ROUTES ---

/**
 * @openapi
 * /meetings/guest/{token}:
 *   get:
 *     summary: Validate a guest invitation token
 *     description: Checks if a guest token is valid, not expired, and not revoked.
 *     tags: [Guest Access]
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Token is valid
 *       401:
 *         description: Invalid or expired token
 */
router.get('/guest/:token', meetingController.validateGuestLink);

/**
 * @openapi
 * /meetings/guest/{token}/join:
 *   post:
 *     summary: Join a meeting as a guest
 *     description: Registers a temporary guest identity. Returns a JWT for API access.
 *     tags: [Guest Access]
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *     responses:
 *       200:
 *         description: Guest joined successfully
 *       400:
 *         description: Display name required
 */
router.post('/guest/:token/join', meetingController.joinAsGuest);

// --- AUTHENTICATED ROUTES ---
router.use(authenticate);

/**
 * @openapi
 * /meetings/{id}/guest-link:
 *   post:
 *     summary: Generate a secure guest invitation link
 *     description: Creates a unique guest token valid for 24 hours.
 *     tags: [Guest Access]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               expires_in_hours:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Guest link created
 */
router.post('/:id/guest-link', meetingController.createGuestLink);
router.post('/:id/invite-guest-email', meetingController.inviteGuestViaEmail);

/**
 * @openapi
 * /meetings/{id}/guest-link/{link_id}/revoke:
 *   patch:
 *     summary: Revoke an active guest invitation link
 *     description: Immediately invalidates a guest token.
 *     tags: [Guest Access]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: link_id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Guest link revoked
 */
router.patch('/:id/guest-link/:link_id/revoke', meetingController.revokeGuestLink);

/**
 * @openapi
 * /meetings:
 *   post:
 *     summary: Schedule and initialize a new meeting session
 *     description: Creates a new meeting record and automatically registers the caller as the 'Host'. Orchestrates initial participant assignments and enforces plan-based resource limits.
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - title
 *               - start_time
 *               - end_time
 *             properties:
 *               title:
 *                 type: string
 *                 description: The name/topic of the meeting.
 *               description:
 *                 type: string
 *                 description: Optional detailed summary of the meeting agenda.
 *               start_time:
 *                 type: string
 *                 format: date-time
 *                 description: Scheduled start timestamp.
  *               end_time:
  *                 type: string
  *                 format: date-time
  *                 description: Scheduled end timestamp.
 *               participant_ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 description: List of internal user IDs to invite as standard participants.
 *               co_host_ids:
 *                 type: array
 *                 items:
 *                   type: integer
 *                 description: List of internal user IDs to invite with administrative (co-host) privileges.
 *     responses:
 *       201:
 *         description: Meeting scheduled successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         meeting:
 *                           $ref: '#/components/schemas/Meeting'
 *                         host:
 *                           $ref: '#/components/schemas/Participant'
 *                         agoraToken:
 *                           type: string
 *       400:
 *         description: Validation error or plan limit exceeded
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 */
router.post('/', meetingController.scheduleMeeting);
router.post('/:id/invite', meetingController.inviteParticipants);

/**
 * @openapi
 * /meetings:
 *   get:
 *     summary: List all meetings for the current tenant
 *     description: Retrieves a comprehensive list of all scheduled, live, and ended meetings within the caller's organization.
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: Meetings retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         meetings:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Meeting'
 *                         total:
 *                           type: integer
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 */
router.get('/', meetingController.listMeetings);

/**
 * @openapi
 * /meetings/user/{userId}:
 *   get:
 *     summary: List meetings for a specific user
 *     description: Returns all meetings where the specified user ID is registered as a participant (host, co-host, or standard participant).
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: User meetings retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         meetings:
 *                           type: array
 *                           items:
 *                             $ref: '#/components/schemas/Meeting'
 *                         total:
 *                           type: integer
 *                         page:
 *                           type: integer
 *                         limit:
 *                           type: integer
 */
router.get('/user/:userId', meetingController.listUserMeetings);

/**
 * @openapi
 * /meetings/{id}:
 *   get:
 *     summary: Retrieve detailed meeting information and current participant list
 *     description: Returns the full state of a specific meeting, including its current status (scheduled/live/ended) and all registered participants with their roles. Enforced by tenant isolation.
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The unique UUID of the meeting session.
 *     responses:
 *       200:
 *         description: Meeting details retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       allOf:
 *                         - $ref: '#/components/schemas/Meeting'
 *                         - type: object
 *                           properties:
 *                             participants:
 *                               type: array
 *                               items:
 *                                 $ref: '#/components/schemas/Participant'
 *       403:
 *         description: Unauthorized access to this meeting
 *       404:
 *         description: Meeting not found
 */
router.get('/:id', meetingController.getMeeting);

/**
 * @openapi
 * /meetings/{id}:
 *   patch:
 *     summary: Update metadata or operational status of an existing meeting
 *     description: Allows the host or organization admin to modify meeting details or manually transition the meeting state.
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The unique UUID of the meeting to update.
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [scheduled, live, ended, cancelled]
 *                 description: Transition the meeting state. Note - standard participants can only join 'live' meetings.
 *     responses:
 *       200:
 *         description: Meeting updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       $ref: '#/components/schemas/Meeting'
 *       404:
 *         description: Meeting not found
 */
router.patch('/:id', meetingController.updateMeeting);

/**
 * @openapi
 * /meetings/{id}:
 *   delete:
 *     summary: Permanently remove a meeting and its associated data
 *     description: Deletes the meeting record and all related participant entries, audit logs, and breakout room configurations. This action is irreversible.
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The unique UUID of the meeting to delete.
 *     responses:
 *       200:
 *         description: Meeting deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       404:
 *         description: Meeting not found
 */
router.delete('/:id', meetingController.deleteMeeting);

/**
 * @openapi
 * /meetings/{id}/join:
 *   post:
 *     summary: Authenticate and obtain access credentials for a meeting session
 *     description: Verifies participant registration and generates a secure Agora RTC token. Crucially, transitions the meeting to 'live' if the Host is joining, or restricts entry if the Host has not yet started the session.
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The unique UUID of the meeting to join.
 *     responses:
 *       200:
 *         description: Successfully joined meeting session
 *         content:
 *           application/json:
 *             schema:
 *               allOf:
 *                 - $ref: '#/components/schemas/ApiResponse'
 *                 - type: object
 *                   properties:
 *                     data:
 *                       type: object
 *                       properties:
 *                         meetingId:
 *                           type: string
 *                         role:
 *                           type: string
 *                         token:
 *                           type: string
 *       403:
 *         description: Not registered or meeting not started
 *       404:
 *         description: Meeting not found
 */
router.post('/:id/join', meetingController.joinMeeting);

/**
 * @openapi
 * /meetings/{id}/leave:
 *   post:
 *     summary: Formalize departure from an active meeting session
 *     description: Records the exit time for the participant and triggers a real-time 'user-left' notification to all other connected members.
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The active meeting session UUID.
 *     responses:
 *       200:
 *         description: Successfully left the meeting
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 */
router.post('/:id/leave', meetingController.leaveMeeting);

/**
 * @openapi
 * /meetings/{id}/promote:
 *   post:
 *     summary: Delegate co-host administrative privileges to a participant
 *     description: Specifically allows the primary Host to escalate a participant's role to 'co-host' mid-session. This grants them moderation powers such as muting and breakout room management.
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The active meeting session UUID.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - user_id
 *             properties:
 *               user_id:
 *                 type: integer
 *                 description: The internal ID of the participant to be promoted.
 *     responses:
 *       200:
 *         description: Participant promoted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ApiResponse'
 *       403:
 *         description: Only host can promote
 *       404:
 *         description: Participant not found
 */
router.post('/:id/promote', meetingController.promoteParticipant);

/**
 * @openapi
 * /meetings/{id}/recordings/start:
 *   post:
 *     summary: Start recording a meeting session
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       201:
 *         description: Recording started
 */
router.post('/:id/recordings/start', meetingController.startRecording);

/**
 * @openapi
 * /meetings/recordings/{recordingId}/stop:
 *   patch:
 *     summary: Stop and save a recording session
 *     tags: [Meetings]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: recordingId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               duration:
 *                 type: integer
 *               size:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Recording saved
 */
router.patch('/recordings/:recordingId/stop', meetingController.stopRecording);

export default router;
