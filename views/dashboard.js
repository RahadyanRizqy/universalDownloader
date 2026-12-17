function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function renderLogin(error) {
  return layout("Admin sign in", `
    <main class="auth-shell">
      <section class="card auth-card">
        <p class="eyebrow">UNIVERSAL DOWNLOADER</p>
        <h1>Admin access</h1>
        <p class="muted">Sign in to create and revoke backend API tokens.</p>
        ${error ? `<p class="notice error">${escapeHtml(error)}</p>` : ""}
        <form method="post" action="/admin/login" class="stack">
          <label for="password">Password</label>
          <input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
          <button type="submit">Sign in</button>
        </form>
      </section>
    </main>
  `);
}

function renderDashboard(tokens, newToken, error) {
  const rows = tokens.length
    ? tokens.map((token) => `
        <tr>
          <td>${escapeHtml(token.name)}</td>
          <td><code>${escapeHtml(token.tokenPrefix)}...</code></td>
          <td>${escapeHtml(token.createdAt)}</td>
          <td>${escapeHtml(token.lastUsedAt || "Never")}</td>
          <td>${token.revokedAt ? `<span class="badge muted-badge">Revoked</span>` : `<span class="badge">Active</span>`}</td>
          <td>${token.revokedAt ? "" : `<form method="post" action="/admin/tokens/${token.id}/revoke"><button class="danger" type="submit">Revoke</button></form>`}</td>
        </tr>`).join("")
    : `<tr><td colspan="6" class="empty">No API tokens have been created.</td></tr>`;

  return layout("Admin dashboard", `
    <header class="topbar">
      <div><p class="eyebrow">UNIVERSAL DOWNLOADER</p><h1>Token control</h1></div>
      <form method="post" action="/admin/logout"><button class="secondary" type="submit">Sign out</button></form>
    </header>
    <main class="dashboard-shell">
      <section class="card">
        <h2>Create API token</h2>
        <p class="muted">Use this token as <code>Authorization: Bearer &lt;token&gt;</code> for HTTP, or as <code>auth.token</code> when connecting with Socket.IO.</p>
        ${error ? `<p class="notice error">${escapeHtml(error)}</p>` : ""}
        <form method="post" action="/admin/tokens" class="inline-form">
          <label class="sr-only" for="token-name">Token name</label>
          <input id="token-name" name="name" type="text" maxlength="100" placeholder="Example: production backend" required>
          <button type="submit">Create token</button>
        </form>
      </section>
      ${newToken ? `<section class="card token-reveal"><h2>Copy this token now</h2><p class="muted">It is shown once and cannot be recovered after you leave this page.</p><code class="token-value">${escapeHtml(newToken)}</code></section>` : ""}
      <section class="card">
        <div class="section-heading"><div><h2>Issued tokens</h2><p class="muted">Revoked tokens are denied immediately.</p></div><span class="count">${tokens.length}</span></div>
        <div class="table-wrap"><table><thead><tr><th>Name</th><th>Prefix</th><th>Created</th><th>Last used</th><th>Status</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      </section>
    </main>
  `);
}

function layout(title, body) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} | Universal Downloader</title>
  <style>
    :root { --ink: #102a43; --muted: #627d98; --paper: #f0f4f8; --card: #ffffff; --edge: #d9e2ec; --accent: #f9703e; --accent-dark: #d84b1d; --danger: #b42318; --success: #027a48; }
    * { box-sizing: border-box; } body { margin: 0; color: var(--ink); background: radial-gradient(circle at top left, #fef3c7, transparent 37%), var(--paper); font: 16px/1.5 Georgia, "Times New Roman", serif; }
    h1, h2, button, input { font-family: "Trebuchet MS", Verdana, sans-serif; } h1, h2, p { margin-top: 0; } h1 { margin-bottom: 0; font-size: clamp(1.7rem, 4vw, 2.5rem); } h2 { font-size: 1.2rem; } code { font-family: Consolas, "Courier New", monospace; }
    .topbar, .dashboard-shell, .auth-shell { width: min(1100px, calc(100% - 2rem)); margin-inline: auto; } .topbar { padding: 2rem 0 1rem; display: flex; align-items: end; justify-content: space-between; gap: 1rem; } .dashboard-shell { padding-bottom: 3rem; display: grid; gap: 1rem; } .auth-shell { min-height: 100vh; display: grid; place-items: center; } .auth-card { width: min(100%, 420px); }
    .card { background: color-mix(in srgb, var(--card) 94%, transparent); border: 1px solid var(--edge); box-shadow: 0 16px 40px rgba(16,42,67,.08); border-radius: 12px; padding: 1.35rem; } .eyebrow { margin-bottom: .25rem; letter-spacing: .13em; color: var(--accent-dark); font: 700 .72rem/1 "Trebuchet MS", Verdana, sans-serif; } .muted { color: var(--muted); } .stack { display: grid; gap: .65rem; } .inline-form { display: flex; gap: .6rem; max-width: 620px; } input { min-width: 0; width: 100%; padding: .7rem .8rem; border: 1px solid #9fb3c8; border-radius: 7px; background: #fff; color: var(--ink); } input:focus { outline: 3px solid #fed7aa; border-color: var(--accent); }
    button { border: 0; border-radius: 7px; padding: .7rem .9rem; background: var(--accent); color: #fff; font-weight: 700; cursor: pointer; white-space: nowrap; } button:hover { background: var(--accent-dark); } button.secondary { background: transparent; border: 1px solid #9fb3c8; color: var(--ink); } button.danger { background: transparent; border: 1px solid #fecdca; color: var(--danger); padding: .42rem .6rem; font-size: .8rem; } .notice { padding: .7rem .8rem; border-radius: 7px; } .notice.error { color: #7a271a; background: #fef3f2; }
    .token-reveal { border-color: #fdba74; background: #fff7ed; } .token-value { display: block; overflow-wrap: anywhere; padding: .75rem; color: #7c2d12; background: #fff; border: 1px dashed #fb923c; border-radius: 7px; } .section-heading { display: flex; justify-content: space-between; align-items: start; gap: 1rem; } .count { min-width: 2rem; text-align: center; padding: .15rem .5rem; border-radius: 100vmax; background: #d9e2ec; font-family: "Trebuchet MS", Verdana, sans-serif; }
    .table-wrap { overflow-x: auto; } table { width: 100%; border-collapse: collapse; min-width: 720px; } th, td { padding: .7rem .5rem; border-bottom: 1px solid var(--edge); text-align: left; vertical-align: middle; } th { color: var(--muted); font: 700 .75rem/1 "Trebuchet MS", Verdana, sans-serif; letter-spacing: .04em; text-transform: uppercase; } td:last-child { text-align: right; } .badge { display: inline-block; padding: .15rem .5rem; border-radius: 99px; color: var(--success); background: #ecfdf3; font: 700 .75rem/1 "Trebuchet MS", Verdana, sans-serif; } .muted-badge { color: var(--muted); background: #edf2f7; } .empty { text-align: center; color: var(--muted); padding: 1.5rem; } .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0,0,0,0); }
    @media (max-width: 600px) { .topbar { align-items: start; flex-direction: column; } .inline-form { flex-direction: column; } .topbar form { width: 100%; } .topbar button { width: 100%; } }
  </style>
</head>
<body>${body}</body>
</html>`;
}

module.exports = { renderDashboard, renderLogin };
