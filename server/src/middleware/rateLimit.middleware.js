export const createUserRateLimiter = ({
  windowMs,
  maxRequests,
  message = 'Too many requests. Please try again shortly.',
}) => {
  const windows = new Map();
  let requestCount = 0;

  return (req, res, next) => {
    const identity = String(
      req.user?._id || req.ip || req.socket?.remoteAddress || 'anonymous'
    );
    const now = Date.now();
    let entry = windows.get(identity);
    if (!entry || entry.expiresAt <= now) {
      entry = { count: 0, expiresAt: now + windowMs };
      windows.set(identity, entry);
    }

    requestCount += 1;
    if (requestCount % 128 === 0 || windows.size > 5000) {
      for (const [key, value] of windows) {
        if (value.expiresAt <= now) windows.delete(key);
      }
    }

    if (entry.count >= maxRequests) {
      const retryAfter = Math.max(1, Math.ceil((entry.expiresAt - now) / 1000));
      res.set('Retry-After', String(retryAfter));
      return res.status(429).json({ success: false, message });
    }

    entry.count += 1;
    return next();
  };
};
