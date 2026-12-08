/**
 * Global request logger: [METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]
 */
export function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    console.log(
      `[${req.method}] [${req.originalUrl}] [${res.statusCode}] [${durationMs.toFixed(1)} ms]`
    );
  });
  next();
}
