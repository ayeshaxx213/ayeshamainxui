const fs = require("fs");
const path = require("path");

const PAYLOAD_PATH = path.join(__dirname, "../../scripts/payload.lua");

function getProtectedPayload() {
  if (!fs.existsSync(PAYLOAD_PATH)) {
    throw new Error("Missing scripts/payload.lua");
  }
  const rawScript = fs.readFileSync(PAYLOAD_PATH, "utf8");
  // Wrap in a clean local scope before serving to the verified client
  return `(function()
${rawScript}
end)()`;
}

module.exports = { getProtectedPayload };
