export function parsePaginationAndSort(query, allowedSortFields = ['createdAt'], defaultSort = '-createdAt') {
  const hasPagination = query.page !== undefined || query.limit !== undefined;
  const page = Math.max(1, Number.parseInt(query.page || '1', 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit || '50', 10) || 50));
  const skip = (page - 1) * limit;

  let sort = defaultSort;
  if (query.sort) {
    const raw = String(query.sort).trim();
    const desc = raw.startsWith('-');
    const field = desc ? raw.slice(1) : raw;
    if (allowedSortFields.includes(field)) {
      sort = desc ? `-${field}` : field;
    }
  }

  return { hasPagination, page, limit, skip, sort };
}

export function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
