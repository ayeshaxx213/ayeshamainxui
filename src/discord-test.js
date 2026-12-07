
const https = require("https");

function testDiscord(url) {
    return new Promise(resolve => {
        console.log(`[TEST] Checking ${url}`);

        const request = https.get(url, response => {
            console.log(`[TEST] HTTP status: ${response.statusCode}`);
            response.resume();
            resolve();
        });

        request.setTimeout(15000, () => {
            console.log("[TEST] Request timed out.");
            request.destroy();
            resolve();
        });

        request.on("error", error => {
            console.error("[TEST] Connection error:", error.message);
            resolve();
        });
    });
}

async function main() {
    await testDiscord("https://discord.com/api/v10/gateway");
    await testDiscord("https://gateway.discord.gg");
    console.log("[TEST] Finished.");
}

main();
