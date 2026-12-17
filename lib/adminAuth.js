const crypto = require("crypto");
const Database = require("better-sqlite3");

const SESSION_COOKIE = "ud_admin_session";
const SESSION_TTL_HOURS = Number(process.env.ADMIN_SESSION_TTL_HOURS || 12);
const secretKey = process.env.SECRET_KEY;
const initialPassword = process.env.INITIAL_PASSWORD;

if (!secretKey || !initialPassword) {
  throw new Error("SECRET_KEY and INITIAL_PASSWORD must be configured in .env before starting the server.");
}

if (!Number.isFinite(SESSION_TTL_HOURS) || SESSION_TTL_HOURS < 1 || SESSION_TTL_HOURS > 168) {
  throw new Error("ADMIN_SESSION_TTL_HOURS must be between 1 and 168.");
}

function configureAdminSessions(dbPath) {
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_sessions (
      id TEXT PRIMARY KEY,
      expires_at_ms INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )
  `);

  const createStatement = db.prepare(`
    INSERT INTO admin_sessions (id, expires_at_ms) VALUES (?, ?)
  `);
  const findStatement = db.prepare(`
    SELECT id FROM admin_sessions WHERE id = ? AND expires_at_ms > ?
  `);
  const deleteStatement = db.prepare(`
    DELETE FROM admin_sessions WHERE id = ?
  `);
  const cleanupStatement = db.prepare(`
    DELETE FROM admin_sessions WHERE expires_at_ms <= ?
  `);

  function sign(sessionId) {
    return crypto.createHmac("sha256", secretKey).update(sessionId).digest("base64url");
  }

  function encodeCookie(sessionId) {
    return `${sessionId}.${sign(sessionId)}`;
  }

  function decodeCookie(cookieValue) {
    if (typeof cookieValue !== "string") {
      return null;
    }

    const separatorIndex = cookieValue.lastIndexOf(".");
    if (separatorIndex < 1) {
      return null;
    }

    const sessionId = cookieValue.slice(0, separatorIndex);
    const signature = cookieValue.slice(separatorIndex + 1);
    const expected = sign(sessionId);
    const providedBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);

    if (providedBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(providedBuffer, expectedBuffer)) {
      return null;
    }

    return sessionId;
  }

  function createSession() {
    cleanupStatement.run(Date.now());
    const sessionId = crypto.randomBytes(32).toString("hex");
    createStatement.run(sessionId, Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000);
    return encodeCookie(sessionId);
  }

  function isValidSession(cookieValue) {
    const sessionId = decodeCookie(cookieValue);
    if (!sessionId) {
      return false;
    }

    cleanupStatement.run(Date.now());
    return Boolean(findStatement.get(sessionId, Date.now()));
  }

  function destroySession(cookieValue) {
    const sessionId = decodeCookie(cookieValue);
    if (sessionId) {
      deleteStatement.run(sessionId);
    }
  }

  return { createSession, destroySession, isValidSession };
}

function isCorrectPassword(candidate) {
  if (typeof candidate !== "string") {
    return false;
  }

  const candidateHash = crypto.createHmac("sha256", secretKey).update(candidate).digest();
  const passwordHash = crypto.createHmac("sha256", secretKey).update(initialPassword).digest();
  return crypto.timingSafeEqual(candidateHash, passwordHash);
}

function parseCookies(header) {
  if (!header) {
    return {};
  }

  return header.split(";").reduce((cookies, item) => {
    const separatorIndex = item.indexOf("=");
    if (separatorIndex > 0) {
      const name = item.slice(0, separatorIndex).trim();
      const value = item.slice(separatorIndex + 1).trim();
      cookies[name] = decodeURIComponent(value);
    }
    return cookies;
  }, {});
}

function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: SESSION_TTL_HOURS * 60 * 60 * 1000,
    path: "/",
  };
}

module.exports = {
  SESSION_COOKIE,
  configureAdminSessions,
  isCorrectPassword,
  parseCookies,
  sessionCookieOptions,
};
