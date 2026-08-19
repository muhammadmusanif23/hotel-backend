const MS_PER_DAY = 1000 * 60 * 60 * 24;
const CANCEL_WINDOW_HOURS = 48;

const startOfDay = (value) => {
  const d = new Date(value);
  d.setHours(0, 0, 0, 0);
  return d;
};

const nightsBetween = (checkIn, checkOut) => {
  const start = startOfDay(checkIn);
  const end = startOfDay(checkOut);
  return Math.round((end - start) / MS_PER_DAY);
};

const cancellationDeadline = (checkIn) => {
  const deadline = new Date(checkIn);
  deadline.setHours(deadline.getHours() - CANCEL_WINDOW_HOURS);
  return deadline;
};

const overlappingNights = (rangeStart, rangeEnd, checkIn, checkOut) => {
  const start = Math.max(startOfDay(rangeStart).getTime(), startOfDay(checkIn).getTime());
  const end = Math.min(startOfDay(rangeEnd).getTime(), startOfDay(checkOut).getTime());
  if (end <= start) return 0;
  return Math.round((end - start) / MS_PER_DAY);
};

module.exports = {
  startOfDay,
  nightsBetween,
  cancellationDeadline,
  overlappingNights,
  CANCEL_WINDOW_HOURS,
};
