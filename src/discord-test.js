
const https = require("https");

function testDiscord(url) {
    return new Promise(resolve => {
        console.log(`\n[TEST] Checking ${url}`);

        const request = https.get(url, response => {
            console.log("[TEST] Status:", response.statusCode);
            console.log("[TEST] Server:", response.headers.server);
            console.log("[TEST] Content-Type:", response.headers["content-type"]);
            console.log("[TEST] Retry-After:", response.headers["retry-after"]);
            console.log("[TEST] Cloudflare Ray:", response.headers["cf-ray"]);

            let body = "";

            response.setEncoding("utf8");

            response.on("data", chunk => {
                if (body.length < 2500) {
                    body += chunk.slice(0, 2500 - body.length);
                }
            });

            response.on("end", () => {
                console.log("[TEST] Response body:");
                console.log(body || "(empty)");
                resolve();
            });
        });

        request.setTimeout(15000, () => {
            console.log("[TEST] Request timed out.");
            request.destroy();
            resolve();
        });

        request.on("error", error => {
            console.error("[TEST] Error:", error.message);
            resolve();
        });
    });
}

async function main() {
    await testDiscord("https://discord.com/api/v10/gateway");
    console.log("\n[TEST] Finished.");
}

main();
