const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const http = require("http");
const { Server } = require("socket.io");

const app = express();

app.use(cors());
app.use(express.json());
app.set("json spaces", 2);
app.use(morgan("dev"));

app.use("/api/bluesky", require("./routes/bluesky"));
app.use("/api/capcut", require("./routes/capcut"));
app.use("/api/dailymotion", require("./routes/dailymotion"));
app.use("/api/douyin", require("./routes/douyin"));
app.use("/api/kuaishou", require("./routes/kuaishou"));
app.use("/api/linkedin", require("./routes/linkedin"));
app.use("/api/meta", require("./routes/facebookInsta"));
app.use("/api/pinterest", require("./routes/pinterest"));
app.use("/api/reddit", require("./routes/reddit"));
app.use("/api/spotify", require("./routes/spotify"));
app.use("/api/snapchat", require("./routes/snapchat"));
app.use("/api/soundcloud", require("./routes/soundcloud"));
app.use("/api/terabox", require("./routes/terabox"));
app.use("/api/threads", require("./routes/threads"));
app.use("/api/tiktok", require("./routes/tiktok"));
app.use("/api/tumblr", require("./routes/tumblr"));
app.use("/api/twitter", require("./routes/twitter"));
app.use("/api/youtube", require("./routes/youtube"));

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
    origin: "*",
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
  twitter: require("./services/twitterService"),
  youtube: require("./services/youtubeService").fetchYouTubeData,
};

io.on("connection", (socket) => {
  console.log("🔌 Socket connected:", socket.id);

  socket.on("download", async ({ platform, url }, callback) => {
    try {
      if (!platform || !url) {
        const error = { success: false, error: "Missing 'platform' or 'url'" };
        if (callback) callback(error);
        socket.emit("download:error", error);
        return;
      }

      const handler = serviceHandlers[platform.toLowerCase()];
      if (!handler) {
        const error = { success: false, error: `Unsupported platform: ${platform}` };
        if (callback) callback(error);
        socket.emit("download:error", error);
        return;
      }

      const data = await handler(url);
      const result = { success: true, data };
      if (callback) callback(result);
      socket.emit("download:result", result);
    } catch (error) {
      const result = { success: false, error: error.message };
      if (callback) callback(result);
      socket.emit("download:error", result);
    }
  });

  socket.on("disconnect", () => {
    console.log("🔌 Socket disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || "127.0.0.1";
server.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
});
