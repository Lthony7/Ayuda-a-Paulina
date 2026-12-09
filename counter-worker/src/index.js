const ALLOWED_ORIGIN = "https://lthony7.github.io";

function cors(origin) {
  const allowed = origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN;
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "no-store",
    "Vary": "Origin"
  };
}

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...headers, "Content-Type": "application/json; charset=utf-8" }
  });
}

async function visitorDigest(ip, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(ip));
  return [...new Uint8Array(signature)].map(byte => byte.toString(16).padStart(2, "0")).join("");
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = cors(origin);
    const url = new URL(request.url);

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (origin && origin !== ALLOWED_ORIGIN) return json({ error: "Origin not allowed" }, 403, headers);
    if (!env.DB) return json({ error: "Database not configured" }, 503, headers);

    try {
      if (url.pathname === "/stats" && request.method === "GET") {
        const row = await env.DB.prepare(
          "SELECT total_visits, unique_visitors FROM campaign_counter WHERE id = 1"
        ).first();
        return json({
          totalVisits: Number(row?.total_visits || 0),
          uniqueVisitors: Number(row?.unique_visitors || 0)
        }, 200, headers);
      }

      if (url.pathname === "/visit" && request.method === "POST") {
        const userAgent = request.headers.get("User-Agent") || "";
        if (/bot|crawler|spider|preview|facebookexternalhit|WhatsApp/i.test(userAgent)) {
          return json({ ignored: true }, 200, headers);
        }

        const ip = request.headers.get("CF-Connecting-IP");
        if (!ip || !env.IP_HASH_SECRET) return json({ error: "Counter not configured" }, 503, headers);

        const digest = await visitorDigest(ip, env.IP_HASH_SECRET);
        await env.DB.batch([
          env.DB.prepare("INSERT OR IGNORE INTO campaign_visitors (ip_hash) VALUES (?)").bind(digest),
          env.DB.prepare(`UPDATE campaign_counter
            SET total_visits = total_visits + 1,
                unique_visitors = (SELECT COUNT(*) FROM campaign_visitors)
            WHERE id = 1`)
        ]);

        const row = await env.DB.prepare(
          "SELECT total_visits, unique_visitors FROM campaign_counter WHERE id = 1"
        ).first();
        return json({
          totalVisits: Number(row?.total_visits || 0),
          uniqueVisitors: Number(row?.unique_visitors || 0)
        }, 200, headers);
      }

      return json({ error: "Not found" }, 404, headers);
    } catch {
      return json({ error: "Counter service unavailable" }, 500, headers);
    }
  }
};
