// Vercel Serverless Function:
// Calls Telegram Bot API `savePreparedInlineMessage` so the Mini App can call
// `Telegram.WebApp.shareMessage(preparedId)` and send a rich photo preview card
// with an "Open in 3D" button directly into any Telegram chat!
//
// ENV required on Vercel:
//   BOT_TOKEN  - token from @BotFather
//   APP_LINK   - Mini App direct link, e.g. https://t.me/my_3d_viewer_bot/viewer

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }
  const token = process.env.BOT_TOKEN;
  const appLink = (process.env.APP_LINK || "").replace(/\/+$/, "");

  if (!token) {
    return res.status(500).json({
      ok: false,
      error: "no_bot_token",
      hint: "Добавьте BOT_TOKEN в Environment Variables на Vercel.",
    });
  }
  if (!appLink) {
    return res.status(500).json({
      ok: false,
      error: "no_app_link",
      hint: "Добавьте APP_LINK (например https://t.me/your_bot/viewer) в Environment Variables на Vercel.",
    });
  }

  try {
    const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
    const userId = Number(body.userId);
    const modelId = String(body.modelId || "").trim();
    const modelName = String(body.name || "3D-модель").slice(0, 80);
    const previewUrl = String(body.previewUrl || "").trim();

    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ ok: false, error: "bad_user_id" });
    }
    if (!/^[a-zA-Z0-9_-]{4,24}$/.test(modelId)) {
      return res.status(400).json({ ok: false, error: "bad_model_id" });
    }

    const openUrl = `${appLink}?startapp=${encodeURIComponent(modelId)}`;
    const caption = `\uD83E\uDDCA ${modelName}\nНажми кнопку ниже, чтобы покрутить модель в 3D.`;

    const result = /^https:\/\/.+/.test(previewUrl)
      ? {
          type: "photo",
          id: `m_${modelId}`,
          photo_url: previewUrl,
          thumbnail_url: previewUrl,
          caption,
          reply_markup: {
            inline_keyboard: [[{ text: "\uD83E\uDDCA Покрутить в 3D", url: openUrl }]],
          },
        }
      : {
          type: "article",
          id: `m_${modelId}`,
          title: modelName,
          input_message_content: { message_text: caption },
          reply_markup: {
            inline_keyboard: [[{ text: "\uD83E\uDDCA Покрутить в 3D", url: openUrl }]],
          },
        };

    const tgResp = await fetch(`https://api.telegram.org/bot${token}/savePreparedInlineMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        user_id: userId,
        result,
        allow_user_chats: true,
        allow_bot_chats: true,
        allow_group_chats: true,
        allow_channel_chats: true,
      }),
    });

    const tgData = await tgResp.json();
    if (!tgData.ok || !tgData.result || !tgData.result.id) {
      return res.status(200).json({
        ok: false,
        error: "tg_api_error",
        description: tgData.description || "Telegram API error",
        openUrl,
      });
    }

    return res.status(200).json({
      ok: true,
      preparedId: tgData.result.id,
      openUrl,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error: "server_error",
      description: String(err && err.message ? err.message : err),
    });
  }
};
