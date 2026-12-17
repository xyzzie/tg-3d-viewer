// Vercel Serverless Function:
// Client-side direct upload token generator for Vercel Blob (supports large 3D files > 4.5 MB)
// + small metadata/preview JSON saver.
//
// ENV required on Vercel:
//   BLOB_READ_WRITE_TOKEN  (added automatically when you connect Vercel Blob Storage to the project)

const { handleUpload } = require("@vercel/blob/client");

const ALLOWED_EXT = /\.(glb|gltf|obj|fbx|stl|png|jpg|jpeg|webp|json)$/i;

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(500).json({
      ok: false,
      error: "no_blob_token",
      hint: "Подключите Vercel Blob в Storage вашего проекта на Vercel.",
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : req.body;
    const jsonResponse = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async (pathname) => {
        if (!ALLOWED_EXT.test(pathname)) {
          throw new Error("Неподдерживаемый формат файла.");
        }
        return {
          allowedContentTypes: [
            "model/gltf-binary",
            "model/gltf+json",
            "application/octet-stream",
            "text/plain",
            "image/jpeg",
            "image/png",
            "image/webp",
            "application/json",
          ],
          maximumSizeInBytes: 50 * 1024 * 1024, // до 50 МБ на модель
          addRandomSuffix: false,
        };
      },
      onUploadCompleted: async () => {
        // Optional webhook callback after upload finishes.
      },
    });
    return res.status(200).json(jsonResponse);
  } catch (err) {
    return res.status(400).json({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
};
