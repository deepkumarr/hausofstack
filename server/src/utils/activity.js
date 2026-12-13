import ActivityLog from '../models/ActivityLog.js';

export async function logActivity({
  user = null,
  action,
  entity,
  entityId = '',
  summary = '',
  meta = {},
}) {
  try {
    await ActivityLog.create({
      actorId: user?._id || null,
      actorEmail: user?.email || 'system',
      actorName: user?.name || 'System',
      action,
      entity,
      entityId: String(entityId || ''),
      summary,
      meta,
    });
  } catch (err) {
    console.error('[activityLog] failed:', err.message);
  }
}
