const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const databasePath = process.env.DATABASE_PATH || path.join(__dirname, "..", "data", "universaldownloader.db");
fs.mkdirSync(path.dirname(databasePath), { recursive: true });

const db = new Database(databasePath);
db.pragma("journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS api_tokens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    token_prefix TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_used_at TEXT,
    revoked_at TEXT
  )
`);

const createTokenStatement = db.prepare(`
  INSERT INTO api_tokens (name, token_hash, token_prefix)
  VALUES (@name, @tokenHash, @tokenPrefix)
`);
const listTokensStatement = db.prepare(`
  SELECT id, name, token_prefix AS tokenPrefix, created_at AS createdAt,
         last_used_at AS lastUsedAt, revoked_at AS revokedAt
  FROM api_tokens
  ORDER BY id DESC
`);
const findTokenStatement = db.prepare(`
  SELECT id FROM api_tokens
  WHERE token_hash = ? AND revoked_at IS NULL
`);
const updateLastUsedStatement = db.prepare(`
  UPDATE api_tokens SET last_used_at = CURRENT_TIMESTAMP WHERE id = ?
`);
const revokeTokenStatement = db.prepare(`
  UPDATE api_tokens SET revoked_at = CURRENT_TIMESTAMP
  WHERE id = ? AND revoked_at IS NULL
`);

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function createApiToken(name) {
  const normalizedName = typeof name === "string" ? name.trim() : "";
  if (!normalizedName || normalizedName.length > 100) {
    throw new Error("Token name must contain 1 to 100 characters.");
  }

  const token = `ud_${crypto.randomBytes(32).toString("base64url")}`;
  createTokenStatement.run({
    name: normalizedName,
    tokenHash: hashToken(token),
    tokenPrefix: token.slice(0, 11),
  });

  return token;
}

function listApiTokens() {
  return listTokensStatement.all();
}

function isValidApiToken(token) {
  if (typeof token !== "string" || !token) {
    return false;
  }

  const record = findTokenStatement.get(hashToken(token));
  if (!record) {
    return false;
  }

  updateLastUsedStatement.run(record.id);
  return true;
}

function revokeApiToken(id) {
  const tokenId = Number(id);
  if (!Number.isInteger(tokenId) || tokenId < 1) {
    return false;
  }

  return revokeTokenStatement.run(tokenId).changes === 1;
}

module.exports = {
  createApiToken,
  databasePath,
  isValidApiToken,
  listApiTokens,
  revokeApiToken,
};
