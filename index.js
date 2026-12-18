require("dotenv").config();

const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const http = require("http");
const { Server } = require("socket.io");
const {
  createApiToken,
  databasePath,
  isValidApiToken,
  listApiTokens,
  revokeApiToken,
} = require("./lib/apiTokens");
const {
  SESSION_COOKIE,
  configureAdminSessions,
  isCorrectPassword,
  parseCookies,
  sessionCookieOptions,
} = require("./lib/adminAuth");
const { renderDashboard, renderLogin } = require("./views/dashboard");

const app = express();
const apiRouter = express.Router();
const adminSessions = configureAdminSessions(databasePath);

app.use(cors({ origin: process.env.CORS_ORIGIN || "*" }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.set("json spaces", 2);
app.use(morgan("dev"));

function getBearerToken(authorization) {
  if (typeof authorization !== "string") return null;
  const [scheme, token] = authorization.split(" ");
  return scheme && token && scheme.toLowerCase() === "bearer" ? token : null;
}

function requireApiToken(req, res, next) {
  const token = getBearerToken(req.get("authorization")) || req.get("x-api-token");
  if (!isValidApiToken(token)) {
    return res.status(401).json({ success: false, error: "A valid API token is required." });
  }
  return next();
}

function isAdminRequest(req) {
  const cookies = parseCookies(req.headers.cookie);
  return adminSessions.isValidSession(cookies[SESSION_COOKIE]);
}

function requireAdmin(req, res, next) {
  return isAdminRequest(req) ? next() : res.redirect("/admin/login");
}

app.get("/admin/login", (req, res) => {
  return isAdminRequest(req) ? res.redirect("/admin") : res.type("html").send(renderLogin());
});

app.post("/admin/login", (req, res) => {
  if (!isCorrectPassword(req.body.password)) {
    return res.status(401).type("html").send(renderLogin("Incorrect password."));
  }
  res.cookie(SESSION_COOKIE, adminSessions.createSession(), sessionCookieOptions());
  return res.redirect("/admin");
});

app.post("/admin/logout", requireAdmin, (req, res) => {
  const cookies = parseCookies(req.headers.cookie);
  adminSessions.destroySession(cookies[SESSION_COOKIE]);
  res.clearCookie(SESSION_COOKIE, { path: "/" });
  return res.redirect("/admin/login");
});

app.get("/admin", requireAdmin, (req, res) => {
  return res.type("html").send(renderDashboard(listApiTokens()));
});

app.post("/admin/tokens", requireAdmin, (req, res) => {
  try {
    const newToken = createApiToken(req.body.name);
    const tokenName = typeof req.body.name === "string" ? req.body.name.trim() : "";
    return res.type("html").send(renderDashboard(listApiTokens(), newToken, null, tokenName));
  } catch (error) {
    return res.status(400).type("html").send(renderDashboard(listApiTokens(), null, error.message));
  }
});

app.post("/admin/tokens/:id/revoke", requireAdmin, (req, res) => {
  revokeApiToken(req.params.id);
  return res.redirect("/admin");
});

apiRouter.use(requireApiToken);
apiRouter.use("/bluesky", require("./routes/bluesky"));
apiRouter.use("/capcut", require("./routes/capcut"));
apiRouter.use("/dailymotion", require("./routes/dailymotion"));
apiRouter.use("/douyin", require("./routes/douyin"));
apiRouter.use("/kuaishou", require("./routes/kuaishou"));
apiRouter.use("/linkedin", require("./routes/linkedin"));
apiRouter.use("/meta", require("./routes/facebookInsta"));
apiRouter.use("/pinterest", require("./routes/pinterest"));
apiRouter.use("/reddit", require("./routes/reddit"));
apiRouter.use("/spotify", require("./routes/spotify"));
apiRouter.use("/snapchat", require("./routes/snapchat"));
apiRouter.use("/soundcloud", require("./routes/soundcloud"));
apiRouter.use("/terabox", require("./routes/terabox"));
apiRouter.use("/threads", require("./routes/threads"));
apiRouter.use("/tiktok", require("./routes/tiktok"));
apiRouter.use("/tumblr", require("./routes/tumblr"));
apiRouter.use("/twitter", require("./routes/twitter"));
apiRouter.use("/youtube", require("./routes/youtube"));
app.use("/api", apiRouter);

const endpoints = [
  "/api/bluesky",
  "/api/capcut",
  "/api/dailymotion",
  "/api/douyin",
  "/api/kuaishou",
  "/api/linkedin",
  "/api/meta",
  "/api/pinterest",
  "/api/reddit",
  "/api/snapchat",
  "/api/spotify",
  "/api/soundcloud",
  "/api/terabox",
  "/api/threads",
  "/api/tiktok",
  "/api/tumblr",
  "/api/twitter",
  "/api/youtube",
];

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    author: "Milan Bhandari",
    contact: "https://www.milanb.com.np/",
    message: "Universal Downloader API is running",
    dashboard: "/admin",
    authentication: {
      http: "Use Authorization: Bearer <api-token> or X-API-Token: <api-token>.",
      socket: "Connect with auth: { token: '<api-token>' }.",
    },
    endpoints,
    socket: {
      event: "download",
      payload: { platform: "youtube", url: "https://..." },
      description: "Emit a 'download' event with { platform, url } to receive results via 'download:result' or 'download:error'",
    },
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: "Endpoint not found",
  });
});

app.use((err, req, res, next) => {
  console.error("❌ Error:", err.message);
  res.status(500).json({
    success: false,
    error: "Internal Server Error",
  });
});

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.CORS_ORIGIN || "*",
    methods: ["GET", "POST"],
  },
});

const serviceHandlers = {
  bluesky: require("./services/blueskyService").fetchBlueskyMedia,
  capcut: require("./services/capcutService").fetchCapcutData,
  dailymotion: require("./services/dailymotionService").fetchDailymotionData,
  douyin: require("./services/douyinService").fetchDouyinVideoInfo,
  kuaishou: require("./services/kuaishouService").scrapeKuaishou,
  linkedin: require("./services/linkedinService").fetchLinkedinData,
  meta: require("./services/facebookInstaService"),
  pinterest: require("./services/pinterestService").fetchPinterestMedia,
  reddit: require("./services/redditService"),
  snapchat: require("./services/snapchatService").fetchSnapchat,
  soundcloud: require("./services/soundcloudService").fetchSoundcloudData,
  spotify: require("./services/spotifyService").fetchSpotify,
  terabox: require("./services/teraboxService").fetchTerabox,
  threads: require("./services/threadsService"),
  tiktok: require("./services/tiktokService").fetchTikTokData,
  tumblr: require("./services/tumblrService").fetchTumblrData,
  twitter: require("./services/twitterService").twitterDownloader,
  youtube: require("./services/youtubeService").fetchYouTubeData,
};

io.use((socket, next) => {
  const token = socket.handshake.auth && socket.handshake.auth.token;
  if (!isValidApiToken(token)) {
    return next(new Error("A valid API token is required."));
  }
  return next();
});

io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on("download", async (payload = {}, callback) => {
    try {
      const { platform, url } = payload;
      if (!platform || !url) {
        const error = { success: false, error: "Missing 'platform' or 'url'" };
        if (typeof callback === "function") callback(error);
        socket.emit("download:error", error);
        return;
      }

      const handler = serviceHandlers[String(platform).toLowerCase()];
      if (!handler) {
        const error = { success: false, error: `Unsupported platform: ${platform}` };
        if (typeof callback === "function") callback(error);
        socket.emit("download:error", error);
        return;
      }

      const data = await handler(url);
      const result = { success: true, data };
      if (typeof callback === "function") callback(result);
      socket.emit("download:result", result);
    } catch (error) {
      const result = { success: false, error: error.message };
      if (typeof callback === "function") callback(result);
      socket.emit("download:error", result);
    }
  });

  socket.on("disconnect", () => {
    console.log("Socket disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "127.0.0.1";
server.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
});
