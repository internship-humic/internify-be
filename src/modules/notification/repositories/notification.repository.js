const prisma = require('../../../helpers/db/db_connection');

class NotificationRepository {
  async create(data) {
    return prisma.notification.create({
      data
    });
  }

  async findManyByUser(userId) {
    return prisma.notification.findMany({
      where: { id_user: parseInt(userId) },
      orderBy: { created_at: 'desc' }
    });
  }

  async findManyByAdmin(adminId) {
    return prisma.notification.findMany({
      where: { id_admin: parseInt(adminId) },
      orderBy: { created_at: 'desc' }
    });
  }

  async findById(id) {
    return prisma.notification.findUnique({
      where: { id: parseInt(id) }
    });
  }

  async updateReadStatus(id, isRead) {
    return prisma.notification.update({
      where: { id: parseInt(id) },
      data: { is_read: isRead }
    });
  }

  async markAllAsReadForUser(userId) {
    return prisma.notification.updateMany({
      where: { 
        id_user: parseInt(userId),
        is_read: false
      },
      data: { is_read: true }
    });
  }

  async markAllAsReadForAdmin(adminId) {
    return prisma.notification.updateMany({
      where: { 
        id_admin: parseInt(adminId),
        is_read: false
      },
      data: { is_read: true }
    });
  }
}

module.exports = new NotificationRepository();
