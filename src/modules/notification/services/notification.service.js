const notificationRepository = require('../repositories/notification.repository');
const taskRepository = require('../../task/repositories/task.repository');
const { getIO } = require('../../../helpers/socket/socket_connection');
const { data, error } = require('../../../helpers/utils/wrapper');
const { NotFoundError, ForbiddenError, BadRequestError } = require('../../../helpers/error');

class NotificationService {
  async createNotificationForIntern(userId, title, message, link = '') {
    try {
      const notification = await notificationRepository.create({
        id_user: parseInt(userId),
        id_admin: null,
        title,
        message,
        link,
        is_read: false
      });

      const io = getIO();
      if (io) {
        io.to(`user:${userId}`).emit('notification', notification);
      }

      return data(notification);
    } catch (err) {
      return error(err);
    }
  }

  async createNotificationForMentor(adminId, title, message, link = '') {
    try {
      const notification = await notificationRepository.create({
        id_user: null,
        id_admin: parseInt(adminId),
        title,
        message,
        link,
        is_read: false
      });

      const io = getIO();
      if (io) {
        io.to(`admin:${adminId}`).emit('notification', notification);
      }

      return data(notification);
    } catch (err) {
      return error(err);
    }
  }

  async createNotificationForProjectInterns(projectId, title, message, link = '') {
    try {
      const project = await taskRepository.findProjectById(projectId);
      if (!project || !project.members) {
        return data([]);
      }

      const results = [];
      for (const member of project.members) {
        const res = await this.createNotificationForIntern(member.id_user, title, message, link);
        if (res.data) {
          results.push(res.data);
        }
      }

      return data(results);
    } catch (err) {
      return error(err);
    }
  }

  async getNotifications(actor = {}) {
    try {
      if (!actor?.id || !actor?.role) {
        return error(new BadRequestError('Authentication data is missing'));
      }

      let notifications = [];
      if (actor.role === 'admin' || actor.role === 'mentor') {
        notifications = await notificationRepository.findManyByAdmin(actor.id);
      } else if (actor.role === 'intern') {
        notifications = await notificationRepository.findManyByUser(actor.id);
      }

      return data(notifications);
    } catch (err) {
      return error(err);
    }
  }

  async markAsRead(idNotification, actor = {}) {
    try {
      if (!actor?.id || !actor?.role) {
        return error(new BadRequestError('Authentication data is missing'));
      }

      const notification = await notificationRepository.findById(idNotification);
      if (!notification) {
        return error(new NotFoundError('Notification not found'));
      }

      if (actor.role === 'intern') {
        if (notification.id_user !== parseInt(actor.id)) {
          return error(new ForbiddenError('Access denied: not your notification'));
        }
      } else if (actor.role === 'admin' || actor.role === 'mentor') {
        if (notification.id_admin !== parseInt(actor.id)) {
          return error(new ForbiddenError('Access denied: not your notification'));
        }
      } else {
        return error(new ForbiddenError('Access denied: invalid role'));
      }

      const updated = await notificationRepository.updateReadStatus(idNotification, true);
      return data(updated);
    } catch (err) {
      return error(err);
    }
  }

  async markAllAsRead(actor = {}) {
    try {
      if (!actor?.id || !actor?.role) {
        return error(new BadRequestError('Authentication data is missing'));
      }

      if (actor.role === 'admin' || actor.role === 'mentor') {
        await notificationRepository.markAllAsReadForAdmin(actor.id);
      } else if (actor.role === 'intern') {
        await notificationRepository.markAllAsReadForUser(actor.id);
      } else {
        return error(new ForbiddenError('Access denied: invalid role'));
      }

      return data({ success: true });
    } catch (err) {
      return error(err);
    }
  }
}

module.exports = new NotificationService();
