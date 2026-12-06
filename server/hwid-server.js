const express = require("express");
const fs = require("fs");
const path = require("path");
const { getProtectedPayload } = require("../src/utils/payloadProtector");

const BINDINGS_PATH = path.join(__dirname, "../data/hwid_bindings.json");

function readBindings() {
  if (!fs.existsSync(BINDINGS_PATH)) {
    fs.writeFileSync(BINDINGS_PATH, JSON.stringify({}, null, 2));
  }
  return JSON.parse(fs.readFileSync(BINDINGS_PATH, "utf8"));
}

function writeBindings(data) {
  fs.writeFileSync(BINDINGS_PATH, JSON.stringify(data, null, 2));
}

function createServer() {
  const app = express();
  app.use(express.json());

  app.get("/", (_req, res) => {
    res.json({ status: "online" });
  });

  app.post("/load/danffa", (req, res) => {
    const { username, key, hwid } = req.body || {};

    if (!username || !key || !hwid) {
      return res.status(400).json({ success: false, reason: "Missing username, key, or hwid" });
    }

    const bindings = readBindings();
    const record = bindings[key];

    if (!record || record.username !== username) {
      return res.status(403).json({ success: false, reason: "Invalid username or key" });
    }

    if (!record.hwid) {
      record.hwid = hwid;
      writeBindings(bindings);
    } else if (record.hwid !== hwid) {
      return res.status(403).json({ success: false, reason: "HWID mismatch" });
    }

    try {
      const chunk = getProtectedPayload();
      return res.json({ success: true, chunk });
    } catch (err) {
      return res.status(500).json({ success: false, reason: "Server payload error" });
    }
  });

  return app;
}

if (require.main === module) {
  require("dotenv").config();
  const app = createServer();
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`HWID server listening on port ${PORT}`));
}

module.exports = { createServer, readBindings, writeBindings };
