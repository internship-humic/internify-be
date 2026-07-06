const express = require('express');
const { notificationController } = require('../modules/notification');
const { verifyJWT } = require('../middleware/verifyJWT');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Notification:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         id_user:
 *           type: integer
 *           nullable: true
 *           example: 1
 *         id_admin:
 *           type: integer
 *           nullable: true
 *           example: null
 *         title:
 *           type: string
 *           example: "Tugas Baru"
 *         message:
 *           type: string
 *           example: "Mentor telah menambahkan tugas baru."
 *         link:
 *           type: string
 *           nullable: true
 *           example: "/intern/projects/some-project-slug/some-task-slug"
 *         is_read:
 *           type: boolean
 *           example: false
 *         created_at:
 *           type: string
 *           format: date-time
 *           example: "2026-06-09T14:00:00.000Z"
 */

/**
 * @swagger
 * /notification-api:
 *   get:
 *     summary: Get notifications for logged-in user
 *     description: Retrieve all notifications for the currently authenticated user (intern, mentor, or admin).
 *     tags: [Notification]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Notifications retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Notification'
 *                 message:
 *                   type: string
 *                   example: "Notifications retrieved successfully"
 *                 code:
 *                   type: integer
 *                   example: 200
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.get('/', verifyJWT, notificationController.getNotifications);

/**
 * @swagger
 * /notification-api/read-all:
 *   patch:
 *     summary: Mark all notifications as read
 *     description: Mark all notifications for the currently authenticated user as read.
 *     tags: [Notification]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All notifications marked as read
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: "All notifications marked as read"
 *                 code:
 *                   type: integer
 *                   example: 200
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.patch('/read-all', verifyJWT, notificationController.markAllAsRead);

/**
 * @swagger
 * /notification-api/{id}/read:
 *   patch:
 *     summary: Mark a single notification as read
 *     description: Mark a specific notification as read by its ID. Users can only read their own notifications.
 *     tags: [Notification]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         schema:
 *           type: integer
 *         required: true
 *         description: Notification ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Notification marked as read
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   $ref: '#/components/schemas/Notification'
 *                 message:
 *                   type: string
 *                   example: "Notification marked as read"
 *                 code:
 *                   type: integer
 *                   example: 200
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden (Accessing another user's notification)
 *       404:
 *         description: Notification not found
 *       500:
 *         description: Internal server error
 */
router.patch('/:id/read', verifyJWT, notificationController.markAsRead);

module.exports = router;
