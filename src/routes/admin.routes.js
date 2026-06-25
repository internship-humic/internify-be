const express = require('express');
const { adminController } = require('../modules/admin');
const { verifyJWT } = require('../middleware/verifyJWT');
const isAdmin = require('../middleware/isAdmin');
const { mentorProfileUpload, mentorProfileUploadErrorHandler } = require('../modules/admin/helpers/mentorProfileUpload.helper');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Admin:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         nama_depan:
 *           type: string
 *           example: "John"
 *         nama_belakang:
 *           type: string
 *           example: "Doe"
 *         email:
 *           type: string
 *           example: "admin@example.com"
 *         role:
 *           type: string
 *           example: "admin"
 *     Mentor:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 4
 *         nama_depan:
 *           type: string
 *           example: Mentor
 *         nama_belakang:
 *           type: string
 *           example: Backend
 *         full_name:
 *           type: string
 *           example: Mentor Backend
 *         email:
 *           type: string
 *           example: mentor.backend@internify.com
 *         role:
 *           type: string
 *           example: mentor
 *         signature:
 *           type: string
 *           nullable: true
 *           example: Mentor-1718000000000
 *         profile_picture:
 *           type: string
 *           nullable: true
 *           example: /uploads/mentor-profiles/1718000000000-profile.png
 *         professional_bio:
 *           type: string
 *           nullable: true
 *           example: Backend mentor for Internify LMS.
 *         created_at:
 *           type: string
 *           format: date-time
 *           example: 2026-06-25T10:00:00.000Z
 *         updated_at:
 *           type: string
 *           format: date-time
 *           example: 2026-06-25T10:00:00.000Z
 *
 *     MentorResponse:
 *       type: object
 *       properties:
 *         status:
 *           type: boolean
 *           example: true
 *         data:
 *           $ref: '#/components/schemas/Mentor'
 *         message:
 *           type: string
 *           example: Mentor berhasil dibuat
 *         code:
 *           type: integer
 *           example: 201
 *
 *     MentorListResponse:
 *       type: object
 *       properties:
 *         status:
 *           type: boolean
 *           example: true
 *         data:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Mentor'
 *         message:
 *           type: string
 *           example: Mentor berhasil diambil
 *         code:
 *           type: integer
 *           example: 200
 *
 *     DeleteMentorResponse:
 *       type: object
 *       properties:
 *         status:
 *           type: boolean
 *           example: true
 *         data:
 *           nullable: true
 *           example: null
 *         message:
 *           type: string
 *           example: Mentor berhasil dihapus
 *         code:
 *           type: integer
 *           example: 200
 */

/**
 * @swagger
 * /admin-api/add:
 *   post:
 *     summary: Create a new admin account
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               nama_depan:
 *                 type: string
 *                 example: "John"
 *               nama_belakang:
 *                 type: string
 *                 example: "Doe"
 *               email:
 *                 type: string
 *                 example: "admin@example.com"
 *               password:
 *                 type: string
 *                 example: "password123"
 *     responses:
 *       200:
 *         description: Admin created successfully
 *       400:
 *         description: Email already exists or unauthorized access
 *       500:
 *         description: Internal server error
 */
router.post("/add", verifyJWT, isAdmin, adminController.addAdmin);

/**
 * @swagger
 * /admin-api/get:
 *   get:
 *     summary: Retrieve all admin account
 *     tags: [Admin]
 *     security:
 *      - bearerAuth: []
 *     responses:
 *       200:
 *         description: Successfully retrieved all admins
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Admin'
 *       500:
 *         description: Internal server error
 */
router.get("/get", verifyJWT, adminController.getAdmins);

/**
 * @swagger
 * /admin-api/mentors:
 *   post:
 *     summary: Create mentor account
 *     description: Create a new mentor account. Only admin can access this endpoint. Profile picture is optional.
 *     tags: [Admin - Mentor]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - nama_depan
 *               - nama_belakang
 *               - email
 *               - password
 *             properties:
 *               nama_depan:
 *                 type: string
 *                 example: Mentor
 *               nama_belakang:
 *                 type: string
 *                 example: Backend
 *               email:
 *                 type: string
 *                 format: email
 *                 example: mentor.backend@internify.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: password123
 *               signature:
 *                 type: string
 *                 nullable: true
 *                 example: Mentor-Backend-Signature
 *               professional_bio:
 *                 type: string
 *                 nullable: true
 *                 example: Backend mentor for Internify LMS.
 *               profile_picture:
 *                 type: string
 *                 format: binary
 *                 description: Optional mentor profile picture. Allowed types are JPEG, JPG, PNG, and WEBP. Max size 2MB.
 *     responses:
 *       201:
 *         description: Mentor created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MentorResponse'
 *       400:
 *         description: Bad request or invalid uploaded file
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden. Only admin can create mentor accounts.
 *       409:
 *         description: Email already registered
 *       417:
 *         description: Validation error
 *       500:
 *         description: Internal server error
 */
router.post(
  '/mentors',
  verifyJWT,
  isAdmin,
  mentorProfileUpload.single('profile_picture'),
  mentorProfileUploadErrorHandler,
  adminController.createMentor
);

/**
 * @swagger
 * /admin-api/mentors:
 *   get:
 *     summary: Get mentor accounts
 *     description: Retrieve all mentor accounts. Only admin can access this endpoint.
 *     tags: [Admin - Mentor]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Mentors retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MentorListResponse'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden. Only admin can view mentor accounts.
 *       500:
 *         description: Internal server error
 */
router.get('/mentors', verifyJWT, isAdmin, adminController.getMentors);

/**
 * @swagger
 * /admin-api/mentors/{id}:
 *   get:
 *     summary: Get mentor detail
 *     description: Retrieve detail of a mentor account by ID. Only admin can access this endpoint.
 *     tags: [Admin - Mentor]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Mentor ID
 *         example: 4
 *     responses:
 *       200:
 *         description: Mentor detail retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MentorResponse'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden. Only admin can view mentor detail.
 *       404:
 *         description: Mentor not found
 *       500:
 *         description: Internal server error
 */
router.get('/mentors/:id', verifyJWT, isAdmin, adminController.getMentorById);

/**
 * @swagger
 * /admin-api/mentors/{id}:
 *   patch:
 *     summary: Update mentor account
 *     description: Update mentor account data by ID. Only admin can access this endpoint. If password is provided, it will be hashed before saving. Profile picture is optional and replaces the old profile picture.
 *     tags: [Admin - Mentor]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Mentor ID
 *         example: 4
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               nama_depan:
 *                 type: string
 *                 example: Mentor
 *               nama_belakang:
 *                 type: string
 *                 example: Backend Updated
 *               email:
 *                 type: string
 *                 format: email
 *                 example: mentor.backend.updated@internify.com
 *               password:
 *                 type: string
 *                 format: password
 *                 example: newpassword123
 *               signature:
 *                 type: string
 *                 nullable: true
 *                 example: Updated-Mentor-Signature
 *               professional_bio:
 *                 type: string
 *                 nullable: true
 *                 example: Updated backend mentor bio.
 *               profile_picture:
 *                 type: string
 *                 format: binary
 *                 description: Optional new mentor profile picture. Allowed types are JPEG, JPG, PNG, and WEBP. Max size 2MB.
 *     responses:
 *       200:
 *         description: Mentor updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/MentorResponse'
 *       400:
 *         description: Bad request or invalid uploaded file
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden. Only admin can update mentor accounts.
 *       404:
 *         description: Mentor not found
 *       409:
 *         description: Email already registered
 *       417:
 *         description: Validation error
 *       500:
 *         description: Internal server error
 */
router.patch(
  '/mentors/:id',
  verifyJWT,
  isAdmin,
  mentorProfileUpload.single('profile_picture'),
  mentorProfileUploadErrorHandler,
  adminController.updateMentor
);

/**
 * @swagger
 * /admin-api/mentors/{id}:
 *   delete:
 *     summary: Delete mentor account
 *     description: Delete a mentor account by ID. Only admin can access this endpoint. Mentor cannot be deleted if they still own one or more projects.
 *     tags: [Admin - Mentor]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Mentor ID
 *         example: 4
 *     responses:
 *       200:
 *         description: Mentor deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/DeleteMentorResponse'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden. Only admin can delete mentor accounts.
 *       404:
 *         description: Mentor not found
 *       409:
 *         description: Mentor cannot be deleted because they still own one or more projects
 *       500:
 *         description: Internal server error
 */
router.delete('/mentors/:id', verifyJWT, isAdmin, adminController.deleteMentor);

module.exports = router;
