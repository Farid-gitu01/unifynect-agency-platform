export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function isValidIndianPhone(phone) {
  const cleaned = String(phone || '').replace(/[\s\-()]/g, '');
  return /^(\+91)?[6-9]\d{9}$/.test(cleaned);
}

export function isValidUrl(url) {
  if (!url) return true;
  try {
    const parsed = new URL(url.startsWith('http') ? url : `https://${url}`);
    return Boolean(parsed.hostname && parsed.hostname.includes('.'));
  } catch {
    return false;
  }
}

export function validateRequiredFields(values, requiredKeys) {
  const errors = {};
  requiredKeys.forEach(({ key, label }) => {
    const val = values[key];
    if (val === undefined || val === null || String(val).trim() === '') {
      errors[key] = `${label} is required.`;
    }
  });
  return errors;
}
