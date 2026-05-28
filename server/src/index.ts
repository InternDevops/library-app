import app from './app';

// Number(...) handles the case where PORT is set but empty string (Number('') === 0 → falsy → fallback).
const PORT = Number(process.env.PORT) || 3001;

// Per Node docs, resuming after an uncaughtException is undefined behavior —
// log, then exit so the supervisor (pm2/systemd/nodemon/docker) restarts with
// a clean in-memory state. Same for unhandled promise rejections.
process.on('uncaughtException', (err) => {
  console.error('uncaughtException:', err);
  process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  console.error('unhandledRejection:', reason);
  process.exit(1);
});

app.listen(PORT, () => {
  console.log(`Library API running on http://localhost:${PORT}`);
});
