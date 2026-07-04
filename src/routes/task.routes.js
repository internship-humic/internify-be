const express = require('express');
const { taskController } = require('../modules/task');
const { verifyJWT } = require('../middleware/verifyJWT');
const isAdmin = require('../middleware/isAdmin');
const isMentorOrAdmin = require('../middleware/isMentorOrAdmin');
const {
  taskUpload,
  taskUploadErrorHandler,
} = require('../modules/task/helpers/taskUpload.helper');

const router = express.Router();

/**
 * @swagger
 * components:
 *   schemas:
 *     Task:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         id_project:
 *           type: integer
 *           example: 1
 *         slug:
 *           type: string
 *           example: laporan-tugas-2
 *         title:
 *           type: string
 *           example: Laporan Tugas 2
 *         description:
 *           type: string
 *           example: Berisi design UI/UX dan user flow dari aplikasi Internify.
 *         deadline_at:
 *           type: string
 *           format: date-time
 *           example: 2026-05-28T23:59:00.000Z
 *         submission_type:
 *           type: string
 *           enum: [file_upload, url_link]
 *           example: file_upload
 *         created_at:
 *           type: string
 *           format: date-time
 *           example: 2026-06-09T10:00:00.000Z
 *         updated_at:
 *           type: string
 *           format: date-time
 *           example: 2026-06-09T10:00:00.000Z
 *
 *     TaskCreateRequest:
 *       type: object
 *       required:
 *         - title
 *         - description
 *         - deadline_date
 *         - specific_time
 *         - submission_type
 *       properties:
 *         title:
 *           type: string
 *           example: Laporan Tugas 2
 *         description:
 *           type: string
 *           example: Berisi design UI/UX dan user flow dari aplikasi Internify.
 *         deadline_date:
 *           type: string
 *           format: date
 *           example: 2026-05-28
 *         specific_time:
 *           type: string
 *           example: "23:59"
 *         submission_type:
 *           type: string
 *           enum: [file_upload, url_link]
 *           example: file_upload
 *
 *     TaskUpdateRequest:
 *       type: object
 *       properties:
 *         title:
 *           type: string
 *           example: Laporan Tugas 2 Updated
 *         description:
 *           type: string
 *           example: Updated task description.
 *         deadline_date:
 *           type: string
 *           format: date
 *           example: 2026-05-30
 *         specific_time:
 *           type: string
 *           example: "23:59"
 *         submission_type:
 *           type: string
 *           enum: [file_upload, url_link]
 *           example: url_link
 *
 *     TaskSubmission:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *           example: 1
 *         id_task:
 *           type: integer
 *           example: 1
 *         id_user:
 *           type: integer
 *           example: 2
 *         file_path:
 *           type: string
 *           nullable: true
 *           example: /uploads/task-submissions/report.pdf
 *         files:
 *           type: array
 *           items:
 *             type: object
 *             properties:
 *               id:
 *                 type: integer
 *                 example: 1
 *               file_path:
 *                 type: string
 *                 example: /uploads/task-submissions/report-part-1.pdf
 *               original_name:
 *                 type: string
 *                 nullable: true
 *                 example: report-part-1.pdf
 *               mime_type:
 *                 type: string
 *                 nullable: true
 *                 example: application/pdf
 *               size_bytes:
 *                 type: integer
 *                 nullable: true
 *                 example: 204800
 *               created_at:
 *                 type: string
 *                 format: date-time
 *                 example: 2026-06-09T10:00:00.000Z
 *         file_paths:
 *           type: array
 *           items:
 *             type: string
 *           example:
 *             - /uploads/task-submissions/report-part-1.pdf
 *             - /uploads/task-submissions/report-part-2.pdf
 *         url_link:
 *           type: string
 *           nullable: true
 *           example: https://drive.google.com/file/example
 *         submitted_at:
 *           type: string
 *           format: date-time
 *           example: 2026-06-09T10:00:00.000Z
 *         updated_at:
 *           type: string
 *           format: date-time
 *           example: 2026-06-09T10:00:00.000Z
 *
 *     InternTaskItem:
 *       allOf:
 *         - $ref: '#/components/schemas/Task'
 *         - type: object
 *           properties:
 *             display_status:
 *               type: string
 *               enum: [pending, done, overdue]
 *               example: pending
 *             my_submission:
 *               nullable: true
 *               $ref: '#/components/schemas/TaskSubmission'
 *
 *     AdminTaskItem:
 *       allOf:
 *         - $ref: '#/components/schemas/Task'
 *         - type: object
 *           properties:
 *             total_members:
 *               type: integer
 *               example: 8
 *             total_submissions:
 *               type: integer
 *               example: 5
 *
 *     AdminTaskSubmissionItem:
 *       type: object
 *       properties:
 *         id_user:
 *           type: integer
 *           example: 1
 *         full_name:
 *           type: string
 *           example: Alex Rivera
 *         email:
 *           type: string
 *           example: alex.rivera@example.com
 *         profile_picture:
 *           type: string
 *           nullable: true
 *           example: null
 *         professional_bio:
 *           type: string
 *           nullable: true
 *           example: Backend developer intern
 *         submitted_at:
 *           type: string
 *           nullable: true
 *           format: date-time
 *           example: 2026-05-25T10:00:00.000Z
 *         display_status:
 *           type: string
 *           enum: [pending, done, overdue]
 *           example: done
 *         submission:
 *           nullable: true
 *           $ref: '#/components/schemas/TaskSubmission'
 *
 *     AdminTaskDetail:
 *       allOf:
 *         - $ref: '#/components/schemas/Task'
 *         - type: object
 *           properties:
 *             project:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 1
 *                 slug:
 *                   type: string
 *                   example: internify-project
 *                 project_name:
 *                   type: string
 *                   example: Internify Project
 *                 project_icon:
 *                   type: string
 *                   example: code
 *             submission_summary:
 *               type: object
 *               properties:
 *                 total_members:
 *                   type: integer
 *                   example: 8
 *                 total_submitted:
 *                   type: integer
 *                   example: 5
 *                 total_done:
 *                   type: integer
 *                   example: 4
 *                 total_pending:
 *                   type: integer
 *                   example: 3
 *                 total_overdue:
 *                   type: integer
 *                   example: 1
 *             submissions:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/AdminTaskSubmissionItem'
 *
 *     InternTaskDetail:
 *       allOf:
 *         - $ref: '#/components/schemas/Task'
 *         - type: object
 *           properties:
 *             project:
 *               type: object
 *               properties:
 *                 id:
 *                   type: integer
 *                   example: 1
 *                 slug:
 *                   type: string
 *                   example: internify-project
 *                 project_name:
 *                   type: string
 *                   example: Internify Project
 *                 project_icon:
 *                   type: string
 *                   example: code
 *             display_status:
 *               type: string
 *               enum: [pending, done, overdue]
 *               example: pending
 *             my_submission:
 *               nullable: true
 *               $ref: '#/components/schemas/TaskSubmission'
 *
 *     TaskResponse:
 *       type: object
 *       properties:
 *         status:
 *           type: boolean
 *           example: true
 *         data:
 *           $ref: '#/components/schemas/Task'
 *         message:
 *           type: string
 *           example: Task created successfully
 *         code:
 *           type: integer
 *           example: 201
 *
 *     TaskListResponse:
 *       type: object
 *       properties:
 *         status:
 *           type: boolean
 *           example: true
 *         data:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Task'
 *         message:
 *           type: string
 *           example: Tasks retrieved successfully
 *         code:
 *           type: integer
 *           example: 200
 *
 *     AdminTaskDetailResponse:
 *       type: object
 *       properties:
 *         status:
 *           type: boolean
 *           example: true
 *         data:
 *           $ref: '#/components/schemas/AdminTaskDetail'
 *         message:
 *           type: string
 *           example: Task detail retrieved successfully
 *         code:
 *           type: integer
 *           example: 200
 *
 *     InternTaskDetailResponse:
 *       type: object
 *       properties:
 *         status:
 *           type: boolean
 *           example: true
 *         data:
 *           $ref: '#/components/schemas/InternTaskDetail'
 *         message:
 *           type: string
 *           example: Task detail retrieved successfully
 *         code:
 *           type: integer
 *           example: 200
 *
 *     TaskSubmissionResponse:
 *       type: object
 *       properties:
 *         status:
 *           type: boolean
 *           example: true
 *         data:
 *           $ref: '#/components/schemas/TaskSubmission'
 *         message:
 *           type: string
 *           example: Task submitted successfully
 *         code:
 *           type: integer
 *           example: 200
 *
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         status:
 *           type: boolean
 *           example: false
 *         data:
 *           nullable: true
 *           example: null
 *         message:
 *           type: string
 *           example: Validation error
 *         code:
 *           type: integer
 *           example: 417
 */

/**
 * @swagger
 * /task-api/projects/{id_project}/tasks:
 *   post:
 *     summary: Create task in project
 *     description: Create a new task inside a project. Project can be referenced by ID or slug. Only admin or mentor can access this endpoint. Mentors can only create tasks in projects they own.
 *     tags: [Task]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id_project
 *         required: true
 *         schema:
 *           oneOf:
 *             - type: integer
 *               example: 1
 *             - type: string
 *               example: internify-project
 *         description: Project ID or slug
 *         example: internify-project
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TaskCreateRequest'
 *     responses:
 *       201:
 *         description: Task created successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TaskResponse'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Project not found
 *       417:
 *         description: Validation error
 *       500:
 *         description: Internal server error
 */
router.post('/projects/:id_project/tasks', verifyJWT, isMentorOrAdmin, taskController.createTask);

/**
 * @swagger
 * /task-api/projects/{id_project}/tasks:
 *   get:
 *     summary: Get project tasks
 *     description: Get all tasks from a project. Project can be referenced by ID or slug. Admin can access any project task list. Intern can only access tasks from their active project.
 *     tags: [Task]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id_project
 *         required: true
 *         schema:
 *           oneOf:
 *             - type: integer
 *               example: 1
 *             - type: string
 *               example: internify-project
 *         description: Project ID or slug
 *         example: internify-project
 *     responses:
 *       200:
 *         description: Tasks retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TaskListResponse'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Project not found
 *       500:
 *         description: Internal server error
 */
router.get('/projects/:id_project/tasks', verifyJWT, taskController.getTasksByProject);

/**
 * @swagger
 * /task-api/tasks/{id}:
 *   get:
 *     summary: Get task detail
 *     description: Get task detail. Admin/mentor receives all intern submissions. Intern receives only their own submission. The path parameter supports task ID. Task slug is also supported when project query is provided.
 *     tags: [Task]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           oneOf:
 *             - type: integer
 *               example: 1
 *             - type: string
 *               example: laporan-tugas-2
 *         description: Task ID or task slug. If task slug is used, project query parameter is required.
 *         example: laporan-tugas-2
 *       - in: query
 *         name: project
 *         required: false
 *         schema:
 *           oneOf:
 *             - type: integer
 *               example: 1
 *             - type: string
 *               example: internify-project
 *         description: Project ID or slug. Required when using task slug instead of numeric task ID.
 *         example: internify-project
 *     responses:
 *       200:
 *         description: Task detail retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               oneOf:
 *                 - $ref: '#/components/schemas/AdminTaskDetailResponse'
 *                 - $ref: '#/components/schemas/InternTaskDetailResponse'
 *             examples:
 *               admin:
 *                 summary: Admin task detail response
 *                 value:
 *                   status: true
 *                   data:
 *                     id: 1
 *                     id_project: 1
 *                     title: "Laporan Tugas 2"
 *                     description: "Berisi design UI/UX dan user flow dari aplikasi Internify."
 *                     deadline_at: "2026-05-28T23:59:00.000Z"
 *                     submission_type: "file_upload"
 *                     created_at: "2026-06-09T10:00:00.000Z"
 *                     updated_at: "2026-06-09T10:00:00.000Z"
 *                     project:
 *                       id: 1
 *                       project_name: "Internify Project"
 *                       project_icon: "code"
 *                     submission_summary:
 *                       total_members: 3
 *                       total_submitted: 2
 *                       total_done: 1
 *                       total_pending: 0
 *                       total_overdue: 2
 *                     submissions:
 *                       - id_user: 1
 *                         full_name: "Rafi Athallah"
 *                         email: "rafi@student.com"
 *                         profile_picture: null
 *                         professional_bio: "Backend developer intern"
 *                         submitted_at: "2026-05-25T10:00:00.000Z"
 *                         display_status: "overdue"
 *                         submission:
 *                           id: 1
 *                           id_task: 1
 *                           id_user: 1
 *                           file_path: "/uploads/task-submissions/report.pdf"
 *                           url_link: null
 *                           submitted_at: "2026-05-25T10:00:00.000Z"
 *                           updated_at: "2026-05-25T10:00:00.000Z"
 *                       - id_user: 2
 *                         full_name: "Alice Smith"
 *                         email: "alice@student.com"
 *                         profile_picture: null
 *                         professional_bio: null
 *                         submitted_at: null
 *                         display_status: "overdue"
 *                         submission: null
 *                   message: "Task detail retrieved successfully"
 *                   code: 200
 *               intern:
 *                 summary: Intern task detail response
 *                 value:
 *                   status: true
 *                   data:
 *                     id: 1
 *                     id_project: 1
 *                     title: "Laporan Tugas 2"
 *                     description: "Berisi design UI/UX dan user flow dari aplikasi Internify."
 *                     deadline_at: "2026-05-28T23:59:00.000Z"
 *                     submission_type: "file_upload"
 *                     created_at: "2026-06-09T10:00:00.000Z"
 *                     updated_at: "2026-06-09T10:00:00.000Z"
 *                     project:
 *                       id: 1
 *                       project_name: "Internify Project"
 *                       project_icon: "code"
 *                     display_status: "pending"
 *                     my_submission:
 *                       id: 1
 *                       id_task: 1
 *                       id_user: 1
 *                       file_path: "/uploads/task-submissions/report.pdf"
 *                       url_link: null
 *                       submitted_at: "2026-05-25T10:00:00.000Z"
 *                       updated_at: "2026-05-25T10:00:00.000Z"
 *                   message: "Task detail retrieved successfully"
 *                   code: 200
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Task not found
 *       500:
 *         description: Internal server error
 */
router.get('/tasks/:id', verifyJWT, taskController.getTaskById);

/**
 * @swagger
 * /task-api/tasks/{id}:
 *   patch:
 *     summary: Update task
 *     description: Update task information. Submission type cannot be changed if the task already has submissions. Only admin or mentor can access this endpoint. Mentors can only update tasks in projects they own. The path parameter supports task ID. Task slug is also supported when project query is provided.
 *     tags: [Task]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           oneOf:
 *             - type: integer
 *               example: 1
 *             - type: string
 *               example: laporan-tugas-2
 *         description: Task ID or task slug. If task slug is used, project query parameter is required.
 *         example: laporan-tugas-2
 *       - in: query
 *         name: project
 *         required: false
 *         schema:
 *           oneOf:
 *             - type: integer
 *               example: 1
 *             - type: string
 *               example: internify-project
 *         description: Project ID or slug. Required when using task slug instead of numeric task ID.
 *         example: internify-project
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/TaskUpdateRequest'
 *     responses:
 *       200:
 *         description: Task updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TaskResponse'
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Task not found
 *       409:
 *         description: Submission type cannot be changed because this task already has submissions
 *       417:
 *         description: Validation error
 *       500:
 *         description: Internal server error
 */
router.patch('/tasks/:id', verifyJWT, isMentorOrAdmin, taskController.updateTask);

/**
 * @swagger
 * /task-api/tasks/{id}:
 *   delete:
 *     summary: Delete task
 *     description: Delete task only if it does not have submissions. Only admin or mentor can access this endpoint. Mentors can only delete tasks in projects they own. The path parameter supports task ID. Task slug is also supported when project query is provided.
 *     tags: [Task]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           oneOf:
 *             - type: integer
 *               example: 1
 *             - type: string
 *               example: laporan-tugas-2
 *         description: Task ID or task slug. If task slug is used, project query parameter is required.
 *         example: laporan-tugas-2
 *       - in: query
 *         name: project
 *         required: false
 *         schema:
 *           oneOf:
 *             - type: integer
 *               example: 1
 *             - type: string
 *               example: internify-project
 *         description: Project ID or slug. Required when using task slug instead of numeric task ID.
 *         example: internify-project
 *     responses:
 *       200:
 *         description: Task deleted successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Task not found
 *       409:
 *         description: Task already has submissions and cannot be deleted
 *       500:
 *         description: Internal server error
 */
router.delete('/tasks/:id', verifyJWT, isMentorOrAdmin, taskController.deleteTask);

const submissionUpload = taskUpload.fields([
  { name: 'submission_files', maxCount: 20 },
  { name: 'submission_file', maxCount: 1 },
]);

/**
 * @swagger
 * /task-api/tasks/{id}/submissions:
 *   post:
 *     summary: Submit task
 *     description: Submit a task as an intern. For file_upload tasks, send submission_file. For url_link tasks, send url_link. The path parameter supports task ID. Task slug is also supported when project query is provided.
 *     tags: [Task]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           oneOf:
 *             - type: integer
 *               example: 1
 *             - type: string
 *               example: laporan-tugas-2
 *         description: Task ID or task slug. If task slug is used, project query parameter is required.
 *         example: laporan-tugas-2
 *       - in: query
 *         name: project
 *         required: false
 *         schema:
 *           oneOf:
 *             - type: integer
 *               example: 1
 *             - type: string
 *               example: internify-project
 *         description: Project ID or slug. Required when using task slug instead of numeric task ID.
 *         example: internify-project
 *     requestBody:
 *       required: false
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               submission_files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Required when task submission_type is file_upload. Send this field multiple times. Max 20 PDF files, 5MB each.
 *               submission_file:
 *                 type: string
 *                 format: binary
 *                 deprecated: true
 *                 description: Deprecated. Use submission_files instead.
 *               url_link:
 *                 type: string
 *                 format: uri
 *                 description: Required when task submission_type is url_link.
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               url_link:
 *                 type: string
 *                 format: uri
 *                 example: https://drive.google.com/file/example
 *     responses:
 *       200:
 *         description: Task submitted successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TaskSubmissionResponse'
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Task not found
 *       417:
 *         description: Validation error
 *       500:
 *         description: Internal server error
 */
router.post(
  '/tasks/:id/submissions',
  verifyJWT,
  submissionUpload,
  taskUploadErrorHandler,
  taskController.submitTask
);

/**
 * @swagger
 * /task-api/submissions/{id}:
 *   patch:
 *     summary: Update submission
 *     description: Update an intern submission. Only the owner intern can update their own submission. For file_upload tasks, send submission_file. For url_link tasks, send url_link.
 *     tags: [Task]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Submission ID
 *         example: 1
 *     requestBody:
 *       required: false
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               submission_files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *                 description: Required when task submission_type is file_upload. Send this field multiple times. Max 20 PDF files, 5MB each.
 *               submission_file:
 *                 type: string
 *                 format: binary
 *                 deprecated: true
 *                 description: Deprecated. Use submission_files instead.
 *               url_link:
 *                 type: string
 *                 format: uri
 *                 description: Required when related task submission_type is url_link.
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               url_link:
 *                 type: string
 *                 format: uri
 *                 example: https://drive.google.com/file/example-updated
 *     responses:
 *       200:
 *         description: Submission updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/TaskSubmissionResponse'
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Submission not found
 *       417:
 *         description: Validation error
 *       500:
 *         description: Internal server error
 */
router.patch(
  '/submissions/:id',
  verifyJWT,
  submissionUpload,
  taskUploadErrorHandler,
  taskController.updateSubmission
);

/**
 * @swagger
 * /task-api/submissions/{id}:
 *   delete:
 *     summary: Delete submission
 *     description: Delete an intern submission. Only the owner intern can delete their own submission.
 *     tags: [Task]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Submission ID
 *         example: 1
 *     responses:
 *       200:
 *         description: Submission deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: boolean
 *                   example: true
 *                 data:
 *                   nullable: true
 *                   example: null
 *                 message:
 *                   type: string
 *                   example: Submission deleted successfully
 *                 code:
 *                   type: integer
 *                   example: 200
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden
 *       404:
 *         description: Submission not found
 *       500:
 *         description: Internal server error
 */
router.delete(
  '/submissions/:id',
  verifyJWT,
  taskController.deleteSubmission
);

module.exports = router;
