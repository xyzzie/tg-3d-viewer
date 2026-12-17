// Vercel Serverless Function: Telegram Bot webhook for @viewer3d_bot
// Supports:
// 1. Inline mode in ANY chat: type "@viewer3d_bot" -> button "Open 3D Viewer" appears immediately
// 2. /start and /3d commands in bot chat -> sends button to launch the Mini App
// 3. GET /api/bot?setup=1 -> registers webhook & bot commands automatically

module.exports = async (req, res) => {
  const token = process.env.BOT_TOKEN;
  const appLink = (process.env.APP_LINK || "https://t.me/viewer3d_bot/viewer").replace(/\/+$/, "");
  const webAppUrl = `https://${req.headers.host || "tg-3d-viewer.vercel.app"}`;

  if (!token) {
    return res.status(500).json({ ok: false, error: "no_bot_token" });
  }

  // One-click webhook setup: open https://tg-3d-viewer.vercel.app/api/bot?setup=1
  if (req.method === "GET") {
    if (req.query && req.query.setup === "1") {
      const webhookUrl = `${webAppUrl}/api/bot`;
      const whResp = await fetch(`https://api.telegram.org/bot${token}/setWebhook`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: webhookUrl,
          allowed_updates: ["message", "inline_query"],
        }),
      });
      const whData = await whResp.json();

      await fetch(`https://api.telegram.org/bot${token}/setMyCommands`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          commands: [
            { command: "start", description: "Открыть 3D-просмотрщик" },
            { command: "3d", description: "Загрузить и отправить 3D-модель" },
          ],
        }),
      });

      return res.status(200).json({ ok: true, webhook: whData, webhookUrl });
    }
    return res.status(200).json({ ok: true, status: "bot webhook ready" });
  }

  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "method_not_allowed" });
  }

  try {
    const update = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});

    // 1. Inline query: user typed "@viewer3d_bot" in ANY chat
    if (update.inline_query) {
      const iq = update.inline_query;
      await fetch(`https://api.telegram.org/bot${token}/answerInlineQuery`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inline_query_id: iq.id,
          cache_time: 10,
          is_personal: true,
          button: {
            text: "\uD83E\uDDCA Загрузить и отправить 3D-модель",
            web_app: { url: webAppUrl },
          },
          results: [
            {
              type: "article",
              id: "open_3d_viewer",
              title: "\uD83E\uDDCA Открыть 3D Model Viewer",
              description: "Отправить ссылку на 3D-просмотрщик в этот чат",
              input_message_content: {
                message_text: `\uD83E\uDDCA 3D Model Viewer — загружай и крути 3D-модели прямо в Telegram:\n${appLink}`,
              },
              reply_markup: {
                inline_keyboard: [[{ text: "\uD83E\uDDCA Открыть 3D Viewer", url: appLink }]],
              },
            },
          ],
        }),
      });
      return res.status(200).json({ ok: true });
    }

    // 2. Direct message / /start / /3d command in bot chat
    if (update.message && update.message.chat) {
      const chatId = update.message.chat.id;
      await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: "\uD83E\uDDCA Нажми кнопку ниже, чтобы открыть 3D-просмотрщик, загрузить модель (.glb / .obj / .fbx / .stl) и отправить превью в любой чат.\n\nВ любом диалоге с другом просто напиши `@viewer3d_bot`.",
          parse_mode: "Markdown",
          reply_markup: {
            inline_keyboard: [
              [{ text: "\uD83E\uDDCA Открыть 3D Viewer", web_app: { url: webAppUrl } }],
            ],
          },
        }),
      });
      return res.status(200).json({ ok: true });
    }

    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(200).json({ ok: false, error: String(err && err.message ? err.message : err) });
  }
};
