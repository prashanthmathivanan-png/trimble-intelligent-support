// --- Individual validator functions ---

export const isTextOnly = (value) => {
  if (!value) return true;
  const regex = /^[a-zA-Z\s]+$/;
  return regex.test(value);
};

export const isEmail = (value) => {
  if (!value || value.includes(" ")) return true;
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(value);
};

export const isNumericOnly = (value) => {
  if (!value) return true;
  const regex = /^\d+$/;
  return regex.test(value);
};

export const isAlphanumeric = (value) => {
  if (!value) return true;
  const regex = /^[a-zA-Z0-9\s]+$/;
  return regex.test(value);
};

export const containsSymbol = (value) => {
  if (!value) return true;
  const regex = /[^a-zA-Z0-9@._-]/;
  return regex.test(value);
};

export const maxLength = (max) => (value) => {
  if (!value) return true;
  return value.length <= max;
};
