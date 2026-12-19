const AuditLog = require('../models/AuditLog');

const logAuditEvent = async ({
  actorId,
  actorRole,
  action,
  targetType,
  targetId,
  clinicId = 'main-clinic',
  metadata = {},
}) => {
  try {
    const auditRecord = await AuditLog.create({
      actorId,
      actorRole,
      action,
      targetType,
      targetId: String(targetId),
      clinicId,
      metadata,
      timestamp: new Date(),
    });
    return auditRecord;
  } catch (err) {
    console.error('Failed to write audit log record:', err.message);
    // Non-blocking for primary transaction, but logged for review
    return null;
  }
};

module.exports = { logAuditEvent };
