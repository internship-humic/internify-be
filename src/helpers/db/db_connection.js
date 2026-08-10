const { PrismaClient } = require('../../generated/prisma');

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'production'
    ? ['error', 'warn']
    : ['query', 'info', 'warn', 'error'],
});

module.exports = prisma