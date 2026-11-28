export const formatTime = (minutes) => {
  if (!minutes) return "30 min";
  const str = String(minutes).trim();
  if (/\bmins?\b/i.test(str)) {
    return str;
  }
  return `${str} min`;
};
