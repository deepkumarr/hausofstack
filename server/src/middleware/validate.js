import { sendError } from '../utils/response.js';

export function validateBody(schema) {
  return (req, res, next) => {
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      }));
      return sendError(res, issues[0]?.message || 'Validation failed', 400, issues);
    }
    req.body = parsed.data;
    return next();
  };
}
