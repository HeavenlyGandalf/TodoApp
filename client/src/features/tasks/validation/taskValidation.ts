export const isValidRunId = (value: string): boolean => /^[A-Za-z0-9_-]{1,64}$/.test(value);
export const isValidTitle = (value: string): boolean => {
  const length = Array.from(value.trim()).length;
  return !value.includes('\u0000') && length >= 1 && length <= 200;
};
