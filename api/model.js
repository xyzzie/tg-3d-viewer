// Vercel Serverless Function:
// Saves model metadata JSON into Vercel Blob and returns a short modelId,
// OR loads model metadata by ?id=<modelId>.

const { put, list } = require("@vercel/blob");
const crypto = require("crypto");

module.exports = async (req, res) => {
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(500).json({
      ok: false,
      error: "no_blob_token",
      hint: "Подключите Vercel Blob в разделе Storage проекта на Vercel.",
    });
  }

  // GET /api/model?id=<modelId> -> load saved model metadata
  if (req.method === "GET") {
    const id = String((req.query && req.query.id) || "").trim();
    if (!/^[a-zA-Z0-9_-]{4,24}$/.test(id)) {
      return res.status(400).json({ ok: false, error: "bad_id" });
    }
    try {
      const prefix = `meta/${id}.json`;
      const found = await list({ prefix, limit: 1 });
      const blob = found.blobs && found.blobs.find((b) => b.pathname === prefix);
      if (!blob) {
        return res.status(404).json({ ok: false, error: "not_found" });
      }
      const resp = await fetch(blob.url);
      const meta = await resp.json();
      return res.status(200).json({ ok: true, model: meta });
    } catch (err) {
      return res.status(500).json({ ok: false, error: String(err.message || err) });
    }
  }

  // POST /api/model -> save { name, ext, modelUrl, previewUrl, author } -> returns { ok, id, meta }
  if (req.method === "POST") {
    try {
      const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
      const modelUrl = String(body.modelUrl || "");
      const previewUrl = String(body.previewUrl || "");
      const name = String(body.name || "3D Model").slice(0, 80);
      const ext = String(body.ext || "glb").toLowerCase().replace(/[^a-z0-9]/g, "");
      const author = String(body.author || "").slice(0, 48);

      if (!/^https:\/\/.+/.test(modelUrl)) {
        return res.status(400).json({ ok: false, error: "bad_model_url" });
      }
      const id = crypto.randomBytes(5).toString("base64url");
      const meta = {
        id,
        name,
        ext: ext || "glb",
        modelUrl,
        previewUrl: /^https:\/\/.+/.test(previewUrl) ? previewUrl : "",
        author,
        createdAt: Date.now(),
      };

      await put(`meta/${id}.json`, JSON.stringify(meta), {
        access: "public",
        contentType: "application/json",
        addRandomSuffix: false,
      });

      return res.status(200).json({ ok: true, id, model: meta });
    } catch (err) {
      return res.status(500).json({ ok: false, error: String(err.message || err) });
    }
  }

  return res.status(405).json({ ok: false, error: "method_not_allowed" });
};
