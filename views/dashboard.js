function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const ICONS = {
  key: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>`,
  plus: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  copy: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  check: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>`,
  close: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>`,
  logout: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>`,
  alert: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
  eye: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>`,
  chevron: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`,
};

function renderLogin(error) {
  return layout(
    "Admin sign in",
    `
    <main class="auth-shell">
      <section class="card auth-card">
        <div class="auth-brand">
          <span class="brand-mark">${ICONS.key}</span>
          <span class="eyebrow">Universal Downloader</span>
        </div>
        <h1>Admin access</h1>
        <p class="muted auth-sub">Sign in with your admin password to manage backend API keys.</p>
        ${error ? `<div class="notice error" role="alert">${ICONS.alert}<span>${escapeHtml(error)}</span></div>` : ""}
        <form method="post" action="/admin/login" class="stack">
          <div class="field">
            <label for="password">Password</label>
            <div class="input-group">
              <input id="password" name="password" type="password" autocomplete="current-password" placeholder="Enter admin password" required autofocus>
              <button type="button" class="icon-toggle" id="toggle-password" aria-label="Show password" title="Show password">${ICONS.eye}</button>
            </div>
          </div>
          <button type="submit" class="btn-primary btn-full">Sign in</button>
        </form>
      </section>
      <p class="auth-foot">Protected API token console &middot; HTTP &amp; Socket.IO</p>
    </main>
    `,
    `
    (function () {
      var btn = document.getElementById("toggle-password");
      var input = document.getElementById("password");
      if (!btn || !input) return;
      btn.addEventListener("click", function () {
        var visible = input.type === "text";
        input.type = visible ? "password" : "text";
        btn.setAttribute("aria-label", visible ? "Show password" : "Hide password");
        btn.setAttribute("title", visible ? "Show password" : "Hide password");
        btn.classList.toggle("active", !visible);
        input.focus();
      });
    })();
    `
  );
}

function renderDashboard(tokens, newToken, error, newTokenName) {
  const activeCount = tokens.filter((token) => !token.revokedAt).length;
  const revokedCount = tokens.length - activeCount;

  const rows = tokens.length
    ? tokens
        .map(
          (token) => `
        <tr class="${token.revokedAt ? "row-revoked" : ""}">
          <td>
            <div class="token-name">${escapeHtml(token.name)}</div>
          </td>
          <td><code class="prefix-chip">${escapeHtml(token.tokenPrefix)}&hellip;</code></td>
          <td class="mono muted-cell">${escapeHtml(token.createdAt)}</td>
          <td class="mono muted-cell">${token.lastUsedAt ? escapeHtml(token.lastUsedAt) : `<span class="never">Never</span>`}</td>
          <td>
            ${
              token.revokedAt
                ? `<span class="badge badge-revoked"><span class="dot"></span>Revoked</span>`
                : `<span class="badge badge-active"><span class="dot"></span>Active</span>`
            }
          </td>
          <td class="col-action">
            ${
              token.revokedAt
                ? `<span class="dash">&mdash;</span>`
                : `<form method="post" action="/admin/tokens/${token.id}/revoke" class="revoke-form" data-token-name="${escapeHtml(token.name)}"><button class="btn-danger" type="submit">Revoke</button></form>`
            }
          </td>
        </tr>`
        )
        .join("")
    : `
      <tr>
        <td colspan="6" class="empty-state">
          <div class="empty-icon">${ICONS.key}</div>
          <p class="empty-title">No API keys yet</p>
          <p class="muted">Create your first API key to authenticate HTTP and Socket.IO clients.</p>
        </td>
      </tr>`;

  const createModal = `
    <dialog id="create-key-modal" class="modal" aria-labelledby="create-modal-title" ${error ? 'data-auto-open="true"' : ""}>
      <div class="modal-card">
        <div class="modal-head">
          <div>
            <h2 id="create-modal-title">Create API Key</h2>
            <p class="muted modal-sub">Generate a new token for HTTP or Socket.IO access.</p>
          </div>
          <button type="button" class="icon-btn" data-close-modal="create-key-modal" aria-label="Close modal">${ICONS.close}</button>
        </div>
        ${error ? `<div class="notice error" role="alert">${ICONS.alert}<span>${escapeHtml(error)}</span></div>` : ""}
        <form method="post" action="/admin/tokens" class="stack">
          <div class="field">
            <label for="token-name">Key name</label>
            <input id="token-name" name="name" type="text" maxlength="100" placeholder="e.g. production-backend" autocomplete="off" required>
            <p class="hint">1&ndash;100 characters to identify where this key is used.</p>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn-secondary" data-close-modal="create-key-modal">Cancel</button>
            <button type="submit" class="btn-primary">${ICONS.plus}<span>API Key</span></button>
          </div>
        </form>
      </div>
    </dialog>`;

  const revealModal = newToken
    ? `
    <dialog id="token-reveal-modal" class="modal" aria-labelledby="reveal-modal-title" data-auto-open="true">
      <div class="modal-card">
        <div class="modal-head">
          <div class="modal-title-group">
            <span class="status-icon success">${ICONS.check}</span>
            <div>
              <h2 id="reveal-modal-title">API Key Created</h2>
              <p class="muted modal-sub">${
                newTokenName
                  ? `Ready for <strong>${escapeHtml(newTokenName)}</strong>`
                  : "Your new API key is ready to use."
              }</p>
            </div>
          </div>
          <button type="button" class="icon-btn" data-close-modal="token-reveal-modal" aria-label="Close modal">${ICONS.close}</button>
        </div>

        <div class="notice warn">
          ${ICONS.alert}
          <span>Copy this API key now. It is shown <strong>only once</strong> and cannot be viewed again after closing.</span>
        </div>

        <div class="copy-box">
          <code id="new-token-value" class="token-value" tabindex="0">${escapeHtml(newToken)}</code>
          <button type="button" id="copy-token-btn" class="btn-copy" aria-live="polite">
            <span class="copy-icon">${ICONS.copy}</span>
            <span class="check-icon" hidden>${ICONS.check}</span>
            <span class="copy-label">Copy</span>
          </button>
        </div>

        <div class="mini-usage">
          <div><span class="usage-tag">HTTP</span> <code>Authorization: Bearer &lt;key&gt;</code></div>
          <div><span class="usage-tag">Socket</span> <code>auth: { token: "&lt;key&gt;" }</code></div>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn-primary" data-close-modal="token-reveal-modal">Done</button>
        </div>
      </div>
    </dialog>`
    : "";

  return layout(
    "Admin dashboard",
    `
    <header class="topbar">
      <div class="brand">
        <span class="brand-mark">${ICONS.key}</span>
        <div>
          <p class="eyebrow">Universal Downloader</p>
          <h1>API Keys</h1>
        </div>
      </div>
      <div class="topbar-actions">
        <form method="post" action="/admin/logout">
          <button class="btn-secondary" type="submit">${ICONS.logout}<span>Sign out</span></button>
        </form>
      </div>
    </header>

    <main class="dashboard-shell">
      <section class="stats-grid" aria-label="Token summary">
        <div class="stat-card">
          <span class="stat-label">Total Keys</span>
          <strong class="stat-value">${tokens.length}</strong>
        </div>
        <div class="stat-card">
          <span class="stat-label">Active</span>
          <strong class="stat-value stat-active">${activeCount}</strong>
        </div>
        <div class="stat-card">
          <span class="stat-label">Revoked</span>
          <strong class="stat-value stat-muted">${revokedCount}</strong>
        </div>
      </section>

      <section class="card table-card">
        <div class="section-heading">
          <div>
            <h2>Issued API Keys</h2>
            <p class="muted">Revoked keys are denied immediately for HTTP and Socket.IO.</p>
          </div>
          <button type="button" id="open-create-modal" class="btn-primary" data-open-create>${ICONS.plus}<span>API Key</span></button>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Prefix</th>
                <th>Created (UTC)</th>
                <th>Last Used</th>
                <th>Status</th>
                <th class="col-action">Action</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </section>

      <details class="card usage-card">
        <summary class="usage-summary">
          <span>Quick authentication reference</span>
          <span class="chevron">${ICONS.chevron}</span>
        </summary>
        <div class="usage-grid">
          <div class="usage-item">
            <p class="usage-title">HTTP REST API</p>
            <p class="muted">Send either header on <code>GET /api/&lt;platform&gt;/download?url=...</code></p>
            <pre><code>Authorization: Bearer &lt;api-token&gt;
X-API-Token: &lt;api-token&gt;</code></pre>
          </div>
          <div class="usage-item">
            <p class="usage-title">Socket.IO Handshake</p>
            <p class="muted">Pass the token in <code>auth.token</code> when opening the socket.</p>
            <pre><code>io("http://localhost:3000", {
  auth: { token: "&lt;api-token&gt;" }
});</code></pre>
          </div>
        </div>
      </details>
    </main>

    ${createModal}
    ${revealModal}
    `,
    `
    (function () {
      var createModal = document.getElementById("create-key-modal");
      var revealModal = document.getElementById("token-reveal-modal");
      var nameInput = document.getElementById("token-name");

      function openDialog(dialog) {
        if (!dialog) return;
        if (typeof dialog.showModal === "function") {
          if (!dialog.open) dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
      }

      function closeDialog(dialog) {
        if (!dialog) return;
        if (typeof dialog.close === "function" && dialog.open) {
          dialog.close();
        } else {
          dialog.removeAttribute("open");
        }
      }

      function openCreate() {
        openDialog(createModal);
        if (nameInput) {
          nameInput.focus();
          nameInput.select();
        }
      }

      document.querySelectorAll("[data-open-create]").forEach(function (btn) {
        btn.addEventListener("click", openCreate);
      });

      document.querySelectorAll("[data-close-modal]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          closeDialog(document.getElementById(btn.getAttribute("data-close-modal")));
        });
      });

      if (createModal) {
        createModal.addEventListener("click", function (event) {
          if (event.target === createModal) closeDialog(createModal);
        });
        if (createModal.getAttribute("data-auto-open") === "true") {
          openCreate();
        }
      }

      if (revealModal && revealModal.getAttribute("data-auto-open") === "true") {
        openDialog(revealModal);
        if (window.history && typeof window.history.replaceState === "function") {
          window.history.replaceState(null, "", "/admin");
        }
      }

      var copyBtn = document.getElementById("copy-token-btn");
      var tokenEl = document.getElementById("new-token-value");
      if (copyBtn && tokenEl) {
        var copyIcon = copyBtn.querySelector(".copy-icon");
        var checkIcon = copyBtn.querySelector(".check-icon");
        var copyLabel = copyBtn.querySelector(".copy-label");
        var resetTimer = null;

        function setCopiedState() {
          copyBtn.classList.add("copied");
          if (copyIcon) copyIcon.hidden = true;
          if (checkIcon) checkIcon.hidden = false;
          if (copyLabel) copyLabel.textContent = "Copied!";
          clearTimeout(resetTimer);
          resetTimer = setTimeout(function () {
            copyBtn.classList.remove("copied");
            if (copyIcon) copyIcon.hidden = false;
            if (checkIcon) checkIcon.hidden = true;
            if (copyLabel) copyLabel.textContent = "Copy";
          }, 2200);
        }

        function fallbackCopy(text) {
          var ta = document.createElement("textarea");
          ta.value = text;
          ta.setAttribute("readonly", "");
          ta.style.position = "fixed";
          ta.style.opacity = "0";
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand("copy");
            setCopiedState();
          } finally {
            document.body.removeChild(ta);
          }
        }

        copyBtn.addEventListener("click", function () {
          var value = tokenEl.textContent || "";
          if (!value) return;
          if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
            navigator.clipboard.writeText(value).then(setCopiedState, function () {
              fallbackCopy(value);
            });
          } else {
            fallbackCopy(value);
          }
        });

        tokenEl.addEventListener("click", function () {
          var range = document.createRange();
          range.selectNodeContents(tokenEl);
          var selection = window.getSelection();
          if (selection) {
            selection.removeAllRanges();
            selection.addRange(range);
          }
        });
      }

      document.querySelectorAll(".revoke-form").forEach(function (form) {
        form.addEventListener("submit", function (event) {
          var name = form.getAttribute("data-token-name") || "this API key";
          if (!window.confirm('Revoke "' + name + '"? Clients using it will lose access immediately.')) {
            event.preventDefault();
          }
        });
      });
    })();
    `
  );
}

function layout(title, body, script = "") {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} | Universal Downloader</title>
  <style>
    :root {
      --bg: #f8fafc;
      --surface: #ffffff;
      --surface-subtle: #f1f5f9;
      --ink: #0f172a;
      --ink-secondary: #334155;
      --muted: #64748b;
      --border: #e2e8f0;
      --border-strong: #cbd5e1;
      --primary: #4f46e5;
      --primary-hover: #4338ca;
      --primary-soft: #eef2ff;
      --success: #047857;
      --success-bg: #ecfdf5;
      --success-border: #a7f3d0;
      --warn: #92400e;
      --warn-bg: #fffbeb;
      --warn-border: #fde68a;
      --danger: #dc2626;
      --danger-bg: #fef2f2;
      --danger-border: #fecaca;
      --radius: 12px;
      --radius-sm: 8px;
      --shadow: 0 1px 2px rgba(15, 23, 42, .05), 0 10px 28px -12px rgba(15, 23, 42, .12);
      --font-sans: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      --font-mono: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace;
    }

    *, *::before, *::after { box-sizing: border-box; }

    body {
      margin: 0;
      min-height: 100vh;
      color: var(--ink);
      background:
        radial-gradient(640px 320px at 8% -5%, rgba(79, 70, 229, .09), transparent 70%),
        radial-gradient(540px 280px at 92% -10%, rgba(14, 165, 233, .08), transparent 70%),
        var(--bg);
      font: 14px/1.55 var(--font-sans);
      -webkit-font-smoothing: antialiased;
    }

    h1, h2, p { margin: 0; }
    h1 { font-size: clamp(1.35rem, 2.6vw, 1.7rem); font-weight: 700; letter-spacing: -.02em; line-height: 1.2; }
    h2 { font-size: 1.05rem; font-weight: 650; letter-spacing: -.01em; }
    code, pre { font-family: var(--font-mono); }

    .topbar, .dashboard-shell {
      width: min(1040px, calc(100% - 2rem));
      margin-inline: auto;
    }

    .topbar {
      padding: 1.75rem 0 1.25rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
    }

    .brand { display: flex; align-items: center; gap: .8rem; }
    .brand-mark {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      display: grid;
      place-items: center;
      color: #fff;
      background: linear-gradient(135deg, #4f46e5, #6366f1);
      box-shadow: 0 6px 14px -6px rgba(79, 70, 229, .6);
      flex-shrink: 0;
    }
    .eyebrow {
      font-size: .7rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: .1em;
      color: var(--primary);
      margin-bottom: .1rem;
    }
    .topbar-actions { display: flex; align-items: center; gap: .6rem; }

    .dashboard-shell {
      padding-bottom: 3rem;
      display: grid;
      gap: 1.15rem;
    }

    .auth-shell {
      min-height: 100vh;
      padding: 1.5rem 1rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 1rem;
    }
    .auth-card { width: min(100%, 400px); padding: 1.85rem; }
    .auth-brand { display: flex; align-items: center; gap: .65rem; margin-bottom: 1.15rem; }
    .auth-sub { margin: .35rem 0 1.25rem; }
    .auth-foot { font-size: .78rem; color: var(--muted); }

    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      padding: 1.25rem 1.35rem;
    }
    .muted { color: var(--muted); }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: .85rem;
    }
    .stat-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      padding: .95rem 1.15rem;
      display: flex;
      flex-direction: column;
      gap: .2rem;
      box-shadow: 0 1px 2px rgba(15, 23, 42, .04);
    }
    .stat-label { font-size: .75rem; font-weight: 600; color: var(--muted); text-transform: uppercase; letter-spacing: .04em; }
    .stat-value { font-size: 1.55rem; font-weight: 700; line-height: 1.15; letter-spacing: -.02em; }
    .stat-active { color: var(--success); }
    .stat-muted { color: var(--muted); }

    .table-card { padding: 0; overflow: hidden; }
    .section-heading {
      padding: 1.15rem 1.35rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      border-bottom: 1px solid var(--border);
    }
    .section-heading p { font-size: .84rem; margin-top: .15rem; }

    .table-wrap { overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; min-width: 680px; }
    th, td { padding: .82rem 1rem; text-align: left; vertical-align: middle; }
    th:first-child, td:first-child { padding-left: 1.35rem; }
    th:last-child, td:last-child { padding-right: 1.35rem; }
    thead th {
      background: #f8fafc;
      color: var(--muted);
      font-size: .72rem;
      font-weight: 700;
      letter-spacing: .05em;
      text-transform: uppercase;
      border-bottom: 1px solid var(--border);
    }
    tbody td { border-bottom: 1px solid var(--border); }
    tbody tr:last-child td { border-bottom: 0; }
    tbody tr:hover { background: #f8fafc; }
    tbody tr.row-revoked { opacity: .72; }

    .token-name { font-weight: 600; color: var(--ink); word-break: break-word; }
    .prefix-chip {
      display: inline-block;
      font-size: .8rem;
      color: var(--ink-secondary);
      background: var(--surface-subtle);
      border: 1px solid var(--border);
      padding: .18rem .48rem;
      border-radius: 6px;
    }
    .mono { font-family: var(--font-mono); font-size: .8rem; }
    .muted-cell { color: var(--ink-secondary); white-space: nowrap; }
    .never { color: var(--muted); font-family: var(--font-sans); font-style: italic; }
    .col-action { text-align: right; white-space: nowrap; }
    .dash { color: var(--border-strong); }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: .38rem;
      padding: .2rem .58rem;
      border-radius: 999px;
      font-size: .74rem;
      font-weight: 650;
      line-height: 1.2;
    }
    .badge .dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
    .badge-active { color: var(--success); background: var(--success-bg); border: 1px solid var(--success-border); }
    .badge-revoked { color: var(--muted); background: var(--surface-subtle); border: 1px solid var(--border); }

    .empty-state { text-align: center; padding: 2.75rem 1rem !important; }
    .empty-icon {
      width: 42px;
      height: 42px;
      margin: 0 auto .7rem;
      border-radius: 12px;
      background: var(--primary-soft);
      color: var(--primary);
      display: grid;
      place-items: center;
    }
    .empty-title { font-weight: 650; font-size: .98rem; margin-bottom: .25rem; }

    .stack { display: grid; gap: 1rem; }
    .field { display: grid; gap: .38rem; }
    label { font-size: .82rem; font-weight: 600; color: var(--ink-secondary); }
    .hint { font-size: .78rem; color: var(--muted); }

    input {
      width: 100%;
      min-width: 0;
      padding: .62rem .8rem;
      font: inherit;
      color: var(--ink);
      background: #fff;
      border: 1px solid var(--border-strong);
      border-radius: var(--radius-sm);
      transition: border-color .15s, box-shadow .15s;
    }
    input:focus {
      outline: none;
      border-color: var(--primary);
      box-shadow: 0 0 0 3px rgba(79, 70, 229, .16);
    }

    .input-group { position: relative; display: flex; align-items: center; }
    .input-group input { padding-right: 2.5rem; }
    .icon-toggle {
      position: absolute;
      right: .35rem;
      width: 30px;
      height: 30px;
      padding: 0;
      border: 0;
      border-radius: 6px;
      background: transparent;
      color: var(--muted);
      display: grid;
      place-items: center;
      cursor: pointer;
    }
    .icon-toggle:hover, .icon-toggle.active { color: var(--primary); background: var(--primary-soft); }

    button {
      font: 600 .86rem/1 var(--font-sans);
      border-radius: var(--radius-sm);
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: .42rem;
      white-space: nowrap;
      transition: background-color .15s, border-color .15s, color .15s, box-shadow .15s, transform .08s;
    }
    button:active { transform: translateY(1px); }

    .btn-primary {
      border: 1px solid var(--primary);
      background: var(--primary);
      color: #fff;
      padding: .62rem .95rem;
      box-shadow: 0 1px 2px rgba(79, 70, 229, .25);
    }
    .btn-primary:hover { background: var(--primary-hover); border-color: var(--primary-hover); }
    .btn-sm { padding: .5rem .8rem; font-size: .82rem; }
    .btn-full { width: 100%; padding: .72rem 1rem; }

    .btn-secondary {
      border: 1px solid var(--border-strong);
      background: #fff;
      color: var(--ink-secondary);
      padding: .6rem .9rem;
    }
    .btn-secondary:hover { background: var(--surface-subtle); color: var(--ink); }

    .btn-danger {
      border: 1px solid var(--danger-border);
      background: #fff;
      color: var(--danger);
      padding: .38rem .68rem;
      font-size: .78rem;
    }
    .btn-danger:hover { background: var(--danger-bg); border-color: #fca5a5; }

    .icon-btn {
      width: 32px;
      height: 32px;
      padding: 0;
      border: 1px solid transparent;
      background: transparent;
      color: var(--muted);
      border-radius: 8px;
      flex-shrink: 0;
    }
    .icon-btn:hover { background: var(--surface-subtle); color: var(--ink); }

    .notice {
      display: flex;
      align-items: flex-start;
      gap: .55rem;
      padding: .72rem .85rem;
      border-radius: var(--radius-sm);
      font-size: .83rem;
      line-height: 1.45;
      margin-bottom: 1rem;
    }
    .notice svg { flex-shrink: 0; margin-top: 2px; }
    .notice.error { color: #991b1b; background: var(--danger-bg); border: 1px solid var(--danger-border); }
    .notice.warn { color: var(--warn); background: var(--warn-bg); border: 1px solid var(--warn-border); }

    .usage-card { padding: 0; }
    .usage-summary {
      list-style: none;
      padding: .95rem 1.35rem;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-weight: 600;
      color: var(--ink-secondary);
      cursor: pointer;
      user-select: none;
    }
    .usage-summary::-webkit-details-marker { display: none; }
    .usage-summary:hover { color: var(--ink); }
    .usage-summary .chevron { display: inline-flex; transition: transform .18s ease; color: var(--muted); }
    .usage-card[open] .usage-summary .chevron { transform: rotate(180deg); }
    .usage-grid {
      padding: 0 1.35rem 1.25rem;
      border-top: 1px solid var(--border);
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 1rem;
      padding-top: 1rem;
    }
    .usage-title { font-weight: 650; font-size: .86rem; margin-bottom: .2rem; }
    .usage-item p { font-size: .8rem; margin-bottom: .5rem; }
    .usage-item pre {
      margin: 0;
      padding: .7rem .85rem;
      border-radius: var(--radius-sm);
      background: #0f172a;
      color: #e2e8f0;
      font-size: .78rem;
      overflow-x: auto;
      line-height: 1.5;
    }

    dialog.modal {
      padding: 0;
      border: 0;
      background: transparent;
      width: min(500px, calc(100% - 1.5rem));
      max-width: none;
      margin: auto;
      overflow: visible;
    }
    dialog.modal::backdrop {
      background: rgba(15, 23, 42, .48);
      backdrop-filter: blur(4px);
    }
    .modal-card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 14px;
      padding: 1.35rem 1.45rem;
      box-shadow: 0 24px 60px -16px rgba(15, 23, 42, .35);
      animation: modalIn .16s ease-out;
    }
    @keyframes modalIn {
      from { opacity: 0; transform: translateY(6px) scale(.985); }
      to { opacity: 1; transform: translateY(0) scale(1); }
    }
    .modal-head {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 1rem;
      margin-bottom: 1.1rem;
    }
    .modal-title-group { display: flex; align-items: center; gap: .75rem; }
    .modal-sub { font-size: .83rem; margin-top: .15rem; }
    .status-icon.success {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      background: var(--success-bg);
      color: var(--success);
      border: 1px solid var(--success-border);
      display: grid;
      place-items: center;
      flex-shrink: 0;
    }
    .modal-actions {
      display: flex;
      justify-content: flex-end;
      gap: .6rem;
      margin-top: 1.2rem;
    }

    .copy-box {
      display: flex;
      align-items: stretch;
      gap: .5rem;
      background: #0f172a;
      border-radius: 10px;
      padding: .5rem .5rem .5rem .85rem;
      border: 1px solid #1e293b;
    }
    .token-value {
      flex: 1;
      min-width: 0;
      align-self: center;
      color: #f8fafc;
      font-size: .82rem;
      line-height: 1.45;
      overflow-wrap: anywhere;
      user-select: all;
      cursor: text;
    }
    .btn-copy {
      border: 1px solid rgba(255, 255, 255, .14);
      background: rgba(255, 255, 255, .1);
      color: #f8fafc;
      padding: .5rem .8rem;
      font-size: .8rem;
      flex-shrink: 0;
    }
    .btn-copy:hover { background: rgba(255, 255, 255, .18); }
    .btn-copy.copied {
      background: var(--success);
      border-color: var(--success);
      color: #fff;
    }

    .mini-usage {
      margin-top: .9rem;
      padding: .7rem .85rem;
      border-radius: var(--radius-sm);
      background: #f8fafc;
      border: 1px solid var(--border);
      display: grid;
      gap: .4rem;
      font-size: .78rem;
      color: var(--ink-secondary);
    }
    .mini-usage code { font-size: .76rem; color: var(--ink); }
    .usage-tag {
      display: inline-block;
      min-width: 48px;
      font-weight: 700;
      font-size: .68rem;
      text-transform: uppercase;
      letter-spacing: .04em;
      color: var(--primary);
    }

    @media (max-width: 680px) {
      .topbar { flex-direction: column; align-items: stretch; }
      .topbar-actions { justify-content: space-between; }
      .topbar-actions > *, .topbar-actions form button { flex: 1; }
      .stats-grid { grid-template-columns: 1fr; }
      .section-heading { flex-direction: column; align-items: stretch; }
      .usage-grid { grid-template-columns: 1fr; }
      .copy-box { flex-direction: column; padding: .75rem; }
      .btn-copy { width: 100%; }
    }
  </style>
</head>
<body>
  ${body}
  ${script ? `<script>${script}</script>` : ""}
</body>
</html>`;
}

module.exports = { renderDashboard, renderLogin };
