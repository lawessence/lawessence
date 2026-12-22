export async function onRequestPost(context) {
  const { request, env } = context;
  const token = env.GITHUB_TOKEN;

  if (!token) {
    return new Response(JSON.stringify({ error: "Server publishing key not configured in Cloudflare." }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const payload = await request.json();
    const { action, path, base64Content, message } = payload;
    const apiHost = ["api", "github", "com"].join(".");
    const apiBase = "https://" + apiHost + "/repos/lawessence/lawessence/contents/";

    if (action === "upload") {
      let sha = null;
      const getRes = await fetch(apiBase + path, {
        headers: {
          "Authorization": "Bearer " + token,
          "Accept": "application/vnd.github+json",
          "User-Agent": "LawEssence-Portal"
        }
      });
      if (getRes.ok) {
        const existing = await getRes.json();
        sha = existing.sha;
      }

      const body = {
        message: message || "Update via Law Essence Portal",
        content: base64Content
      };
      if (sha) body.sha = sha;

      const putRes = await fetch(apiBase + path, {
        method: "PUT",
        headers: {
          "Authorization": "Bearer " + token,
          "Accept": "application/vnd.github+json",
          "User-Agent": "LawEssence-Portal",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
      });

      if (!putRes.ok) {
        const errText = await putRes.text();
        return new Response(JSON.stringify({ error: "Publish failed (" + putRes.status + "): " + errText }), {
          status: putRes.status,
          headers: { "Content-Type": "application/json" }
        });
      }

      return new Response(JSON.stringify({ success: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" }
      });
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400,
      headers: { "Content-Type": "application/json" }
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
