exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const body = JSON.parse(event.body || '{}');
    const {
      booking_id,
      nama,
      phone,
      email,
      pakej,
      jumlah,
      kaedah_bayaran,
      tarikh_slot,
      masa_slot,
      plat_no
    } = body;

    const secretKey = process.env.TOYYIBPAY_SECRET_KEY;
    const categoryCode = process.env.TOYYIBPAY_CATEGORY_CODE;
    const baseUrl = (process.env.TOYYIBPAY_BASE_URL || 'https://toyyibpay.com').replace(/\/$/, '');
    const siteUrl = (process.env.SITE_URL || `https://${event.headers.host}`).replace(/\/$/, '');

    if (!secretKey || !categoryCode) {
      return {
        statusCode: 500,
        body: JSON.stringify({ error: 'Kunci TOYYIBPAY belum ditetapkan di Environment Variables Netlify.' })
      };
    }

    const amountInCents = Math.round(Number(jumlah) * 100);
    if (!amountInCents || amountInCents < 100) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Jumlah bayaran tidak sah (minimum RM 1.00).' })
      };
    }

    const billName = (kaedah_bayaran === 'Deposit Tempatan'
      ? 'Deposit Zeqidas Detail'
      : 'Tempahan Zeqidas Detail').slice(0, 30);

    const rawDesc = `${tarikh_slot || ''} ${masa_slot || ''} ${plat_no || ''} ${pakej || ''}`
      .replace(/[^a-zA-Z0-9\s\-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    const billDescription = (rawDesc || 'Servis Zeqidas Detail').slice(0, 100);

    const cleanPhone = String(phone || '').replace(/[^0-9]/g, '');
    const orderId = booking_id ? String(booking_id) : `ZQD-${Date.now()}`;

    const params = new URLSearchParams({
      userSecretKey: secretKey,
      categoryCode: categoryCode,
      billName: billName,
      billDescription: billDescription,
      billPriceSetting: '1',
      billPayorInfo: '1',
      billAmount: String(amountInCents),
      billReturnUrl: `${siteUrl}/`,
      billCallbackUrl: `${siteUrl}/.netlify/functions/toyyibpay-callback`,
      billExternalReferenceNo: orderId,
      billTo: String(nama || 'Pelanggan').slice(0, 50),
      billEmail: String(email || 'zeqidas.studio@gmail.com').trim(),
      billPhone: cleanPhone,
      billPaymentChannel: '0',
      billChargeToCustomer: '',
      billDisplayMerchant: '1'
    });

    const response = await fetch(`${baseUrl}/index.php/api/createBill`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString()
    });

    const rawText = await response.text();
    let result;
    try {
      result = JSON.parse(rawText);
    } catch {
      return {
        statusCode: 502,
        body: JSON.stringify({ error: 'Respon tidak sah daripada ToyyibPay', detail: rawText })
      };
    }

    const billCode = Array.isArray(result) ? result[0]?.BillCode : result?.BillCode;
    if (!billCode) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'Gagal mencipta bil ToyyibPay', detail: result })
      };
    }

    // Simpan bill_code ke Supabase
    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
    if (booking_id && supabaseUrl && supabaseKey) {
      const headers = {
        'Content-Type': 'application/json',
        apikey: supabaseKey
      };
      // Hanya guna Authorization: Bearer jika guna kunci lama (JWT eyJ...)
      if (!supabaseKey.startsWith('sb_')) {
        headers.Authorization = `Bearer ${supabaseKey}`;
      }

      await fetch(`${supabaseUrl}/rest/v1/bookings?id=eq.${encodeURIComponent(booking_id)}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ bill_code: billCode, payment_status: 'PENDING' })
      });
    }

    return {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        billCode,
        paymentUrl: `${baseUrl}/${billCode}`
      })
    };
  } catch (err) {
    return {
      statusCode: 500,
      body: JSON.stringify({ error: err.message })
    };
  }
};
