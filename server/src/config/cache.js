import NodeCache from 'node-cache';

const ttlSeconds = Number(process.env.CACHE_TTL_SECONDS) || 60;

/**
 * Shared in-memory cache for frequently read clinic data (doctor list, slots).
 */
export const clinicCache = new NodeCache({
  stdTTL: ttlSeconds,
  checkperiod: Math.max(10, Math.floor(ttlSeconds / 2)),
  useClones: false,
});

export const CACHE_KEYS = {
  DOCTORS_ALL: 'doctors:all',
  DOCTORS_AVAILABLE: 'doctors:available',
  DOCTOR_SLOTS: (doctorId, date) => `slots:${doctorId}:${date}`,
};

/**
 * Invalidate all doctor list cache entries.
 */
export function invalidateDoctorListCache() {
  clinicCache.del([CACHE_KEYS.DOCTORS_ALL, CACHE_KEYS.DOCTORS_AVAILABLE]);
}

/**
 * Invalidate cached slot availability for a specific doctor and date.
 * @param {string} doctorId
 * @param {string} date
 */
export function invalidateSlotCache(doctorId, date) {
  if (doctorId && date) {
    const isoDay =
      date instanceof Date ? date.toISOString().slice(0, 10) : String(date).slice(0, 10);
    clinicCache.del(CACHE_KEYS.DOCTOR_SLOTS(String(doctorId), isoDay));
  }
}
