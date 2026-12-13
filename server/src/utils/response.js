export function sendSuccess(res, data = null, message = 'OK', status = 200, pagination = undefined) {
  const payload = {
    success: true,
    data,
    message,
  };
  if (pagination) {
    payload.pagination = pagination;
  }
  return res.status(status).json(payload);
}

export function sendError(res, message = 'Something went wrong', status = 500, errors = undefined) {
  const payload = {
    success: false,
    data: null,
    message,
  };
  if (errors) {
    payload.errors = errors;
  }
  return res.status(status).json(payload);
}

export function buildPagination(page, limit, total) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}
