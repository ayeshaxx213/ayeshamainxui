-- Client Loader Script
local USERNAME = "demo_user"
local KEY = "DEMO-KEY-1234-5678"
local HWID = game:GetService("RbxAnalyticsService"):GetClientId()
local HttpService = game:GetService("HttpService")

local ok, response = pcall(function()
    local req = (request or (syn and syn.request) or (http and http.request) or (fluxus and fluxus.request))
    if not req then
        error("Executor does not support HTTP requests.")
    end
    return req({
        Url = "https://your-service-name.onrender.com/load/danffa",
        Method = "POST",
        Headers = { ["Content-Type"] = "application/json" },
        Body = HttpService:JSONEncode({
            username = USERNAME,
            key = KEY,
            hwid = HWID
        })
    })
end)

if not ok then
    error("[Loader] Could not reach server: " .. tostring(response))
end

local successDecode, data = pcall(function()
    return HttpService:JSONDecode(response.Body)
end)

if not successDecode or type(data) ~= "table" then
    error("[Loader] Invalid server response.")
end

if not data.success then
    if data.reason == "HWID mismatch" then
        game:GetService("Players").LocalPlayer:Kick("Wrong device detected. Use the Discord panel to reset your HWID.")
    end
    error("[Loader] " .. (data.reason or "Unauthorized"))
end

local fn, err = loadstring(data.chunk)
if not fn then
    error("[Loader] Failed to compile chunk: " .. tostring(err))
end
fn()
