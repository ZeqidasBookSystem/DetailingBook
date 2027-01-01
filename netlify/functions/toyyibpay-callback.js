const crypto = require('crypto');

function escapeTg(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function sendTelegramAlert(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return;
  try {
    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true
      })
    });
  } catch (err) {
    console.warn('Telegram alert error:', err.message);
  }
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: 'Method Not Allowed' };
  }

  try {
    const params = new URLSearchParams(event.body || '');
    const refno = params.get('refno') || '';
    const status = params.get('status') || ''; // 1=Berjaya, 2=Menunggu, 3=Gagal
    const billcode = params.get('billcode') || '';
    const orderId = params.get('order_id') || '';
    const amount = params.get('amount') || '';
    const receivedHash = params.get('hash') || '';

    const secretKey = process.env.TOYYIBPAY_SECRET_KEY || '';
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;

    const expectedHash = crypto
      .createHash('md5')
      .update(`${secretKey}${status}${orderId}${refno}ok`)
      .digest('hex');

    if (receivedHash && receivedHash.toLowerCase() !== expectedHash.toLowerCase()) {
      console.error('Hash ToyyibPay tidak sepadan!', { orderId, billcode });
      return { statusCode: 400, body: 'Invalid hash' };
    }

    let paymentStatus = 'PENDING';
    if (status === '1') paymentStatus = 'PAID';
    else if (status === '3') paymentStatus = 'FAILED';

    let bookingInfo = null;
    if (supabaseUrl && supabaseKey && (orderId || billcode)) {
      const headers = {
        'Content-Type': 'application/json',
        apikey: supabaseKey,
        Prefer: 'return=representation'
      };
      if (!supabaseKey.startsWith('sb_')) headers.Authorization = `Bearer ${supabaseKey}`;

      const filter = /^\d+$/.test(orderId)
        ? `id=eq.${encodeURIComponent(orderId)}`
        : `bill_code=eq.${encodeURIComponent(billcode)}`;

      const sbRes = await fetch(`${supabaseUrl}/rest/v1/bookings?${filter}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          payment_status: paymentStatus,
          bill_code: billcode,
          ref_no: refno
        })
      });

      try {
        const rows = await sbRes.json();
        if (Array.isArray(rows) && rows.length > 0) bookingInfo = rows[0];
      } catch (e) {}
    }

    // Hantar notifikasi Telegram status bayaran
    if (status === '1') {
      await sendTelegramAlert(
        `✅ <b>BAYARAN BERJAYA (PAID) — #${escapeTg(bookingInfo?.id || orderId)}</b>\n` +
        `━━━━━━━━━━━━━━━━━━\n` +
        (bookingInfo
          ? `👤 <b>Pelanggan:</b> ${escapeTg(bookingInfo.customer_name)} (<b>${escapeTg(bookingInfo.plate_number)}</b>)\n` +
            `📅 <b>Slot:</b> ${escapeTg(bookingInfo.booking_date)} @ ${escapeTg(bookingInfo.slot_time)}\n` +
            `📦 <b>Pakej:</b> ${escapeTg(bookingInfo.service_name)}\n`
          : '') +
        `💰 <b>Dibayar:</b> RM ${escapeTg(amount || (bookingInfo?.amount ?? '-'))}\n` +
        `🧾 <b>Bill Code:</b> <code>${escapeTg(billcode)}</code>\n` +
        `🔖 <b>Ref No:</b> <code>${escapeTg(refno)}</code>`
      );
    } else if (status === '3') {
      await sendTelegramAlert(
        `❌ <b>BAYARAN GAGAL — #${escapeTg(bookingInfo?.id || orderId)}</b>\n` +
        (bookingInfo ? `👤 ${escapeTg(bookingInfo.customer_name)} (${escapeTg(bookingInfo.plate_number)})\n` : '') +
        `🧾 Bill Code: <code>${escapeTg(billcode)}</code>`
      );
    }

    return { statusCode: 200, body: 'OK' };
  } catch (err) {
    console.error('Callback error:', err);
    return { statusCode: 500, body: 'Error' };
  }
};
