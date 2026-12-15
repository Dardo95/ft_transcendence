/** Shared Socket.IO CORS options derived from `FRONTEND_URL` and `NODE_ENV`. */
const defaultOrigins =
  process.env.NODE_ENV === 'production'
    ? 'https://localhost:8443'
    : 'http://localhost:5173,https://localhost:8443';

const allowedOrigins = [
  ...(process.env.FRONTEND_URL ?? defaultOrigins).split(','),
  process.env.PUBLIC_URL ?? '',
]
  .map((origin) => origin.trim())
  .filter(Boolean);

export const websocketOptions = {
  cors: {
    origin: allowedOrigins,
    credentials: true,
  },
};
