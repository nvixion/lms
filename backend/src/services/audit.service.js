const { prisma } = require('../config/db');

/**
 * Creates an audit log record safely
 */
const logAudit = async ({
  actorId,
  action,
  targetType,
  targetId,
  summary,
  metadata = {},
  ipAddress = null,
}) => {
  try {
    return await prisma.auditLog.create({
      data: {
        actorId: actorId || null,
        action,
        targetType,
        targetId: String(targetId),
        summary,
        metadata: metadata || {},
        ipAddress: ipAddress || null,
      },
    });
  } catch (error) {
    console.error('Failed to log audit event:', error.message);
    return null;
  }
};

module.exports = {
  logAudit,
};
