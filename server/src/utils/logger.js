function formatLine(level, message, meta) {
  const ts = new Date().toISOString();
  const base = `[${ts}] [${level.toUpperCase()}] ${message}`;
  if (meta !== undefined) {
    return `${base} ${typeof meta === 'string' ? meta : JSON.stringify(meta)}`;
  }
  return base;
}

export const logger = {
  info(message, meta) {
    console.log(formatLine('info', message, meta));
  },
  warn(message, meta) {
    console.warn(formatLine('warn', message, meta));
  },
  error(message, meta) {
    console.error(formatLine('error', message, meta));
  },
};
