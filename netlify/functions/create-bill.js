<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="format-detection" content="telephone=no">
  <title>ZEQIDAS BOOKING - Zeqidas Detail Sarikei</title>
  
  <!-- ========================================================= -->
  <!-- TETAPAN IKON APLIKASI (ADD TO HOME SCREEN) IPHONE & ANDROID -->
  <!-- ========================================================= -->
  <link rel="icon" type="image/png" sizes="192x192" href="https://i.postimg.cc/50JkSRFd/icon-Katalogue.png">
  <link rel="apple-touch-icon" sizes="180x180" href="https://i.postimg.cc/50JkSRFd/icon-Katalogue.png">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="ZEQIDAS BOOKING">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="application-name" content="ZEQIDAS BOOKING">
  <meta name="theme-color" content="#0B0B0E">

  <!-- Supabase JS Client CDN -->
  <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
  
  <!-- Chart.js CDN (Untuk Carta Pai Analisis Bulanan) -->
  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
  
  <script src="https://cdn.tailwindcss.com"></script>
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;600;700;800;900&display=swap" rel="stylesheet">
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

    const supabaseUrl = process.env.SUPABASE_URL;
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
    if (booking_id && supabaseUrl && supabaseKey) {
      await fetch(`${supabaseUrl}/rest/v1/bookings?id=eq.${encodeURIComponent(booking_id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseKey,
          Authorization: `Bearer ${supabaseKey}`
        },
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
  
  <style>
    * {
      -webkit-tap-highlight-color: transparent;
      box-sizing: border-box;
    }
    body {
      font-family: 'Plus Jakarta Sans', sans-serif;
      background-color: #0B0B0E;
      -webkit-overflow-scrolling: touch;
    }
    .glass-card {
      background: rgba(22, 22, 29, 0.7);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(255, 255, 255, 0.08);
    }
    .glass-card-hover:hover {
      border-color: rgba(255, 107, 0, 0.5);
      box-shadow: 0 0 25px rgba(255, 107, 0, 0.2);
    }
    .glass-modal {
      background: rgba(15, 15, 20, 0.96);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border: 1px solid rgba(255, 107, 0, 0.35);
    }
    
    /* Custom Scrollbar */
    .custom-scroll::-webkit-scrollbar {
      width: 5px;
    }
    .custom-scroll::-webkit-scrollbar-track {
      background: rgba(255, 255, 255, 0.02);
    }
    .custom-scroll::-webkit-scrollbar-thumb {
      background: rgba(255, 107, 0, 0.4);
      border-radius: 999px;
    }
    .custom-scroll::-webkit-scrollbar-thumb:hover {
      background: rgba(255, 107, 0, 0.8);
    }

    /* Hide scrollbar */
    .scrollbar-none::-webkit-scrollbar {
      display: none;
    }
    .scrollbar-none {
      -ms-overflow-style: none;
      scrollbar-width: none;
    }

    /* Gayaan Ikon Kalendar / Tarikh */
    input[type="date"] {
      color-scheme: dark !important;
    }
    input[type="date"]::-webkit-calendar-picker-indicator {
      filter: invert(1) !important;
      cursor: pointer !important;
      opacity: 0.95 !important;
    }

    /* Premium Glow Text Effect */
    .hero-glow-title {
      text-shadow: 0 0 20px rgba(255, 107, 0, 0.6), 0 0 40px rgba(255, 107, 0, 0.3);
    }

    /* Animasi Putaran Perlahan Setem */
    @keyframes spinSlow {
      from { transform: rotate(0deg); }
      to { transform: rotate(360deg); }
    }
    .animate-spin-slow {
      animation: spinSlow 20s linear infinite;
    }

    /* Animasi Denyutan Glow Butang Tulis Ulasan */
    @keyframes fastPulsingGlow {
      0%, 100% {
        box-shadow: 0 0 10px rgba(255, 107, 0, 0.6), 0 0 20px rgba(255, 107, 0, 0.4);
        transform: scale(1);
      }
      50% {
        box-shadow: 0 0 25px rgba(255, 107, 0, 1), 0 0 40px rgba(255, 107, 0, 0.8);
        transform: scale(1.03);
      }
    }
    .animate-fast-glow {
      animation: fastPulsingGlow 1.2s infinite ease-in-out;
    }

    /* Animasi Glow Border Berdenyut Pantas Bagi Badge Ulasan */
    @keyframes fastPulsingBorderGlow {
      0%, 100% {
        border-color: rgba(255, 107, 0, 0.35);
        box-shadow: 0 0 12px rgba(255, 107, 0, 0.25), inset 0 0 10px rgba(255, 107, 0, 0.1);
      }
      50% {
        border-color: rgba(255, 107, 0, 0.95);
        box-shadow: 0 0 28px rgba(255, 107, 0, 0.75), inset 0 0 18px rgba(255, 107, 0, 0.3);
      }
    }
    .animate-border-glow-fast {
      animation: fastPulsingBorderGlow 1.3s infinite ease-in-out;
    }

    /* Toast Slide In */
    @keyframes toastSlideIn {
      from { transform: translateY(-100%); opacity: 0; }
      to { transform: translateY(0); opacity: 1; }
    }
    .animate-toast {
      animation: toastSlideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
    }
  </style>
</head>
<body class="text-zinc-100 antialiased relative min-h-screen pb-12 overflow-x-hidden">

  <!-- BAR KHAS TIKTOK / IN-APP BROWSER (MUNCUL JIKA DIBUKA DI TIKTOK ANDROID) -->
  <div id="inAppBrowserBanner" class="hidden bg-gradient-to-r from-amber-600 via-orange-600 to-amber-700 text-white px-4 py-2.5 text-xs font-bold shadow-lg flex items-center justify-between sticky top-0 z-50">
    <div class="flex items-center gap-2">
      <span class="text-base">🚀</span>
      <span class="leading-tight">Buka di Pelayar Utama (Chrome) untuk pembayaran FPX yang lebih lancar.</span>
    </div>
    <button onclick="openInExternalBrowser()" class="bg-black/40 hover:bg-black/60 text-white px-3 py-1.5 rounded-lg text-[11px] font-black border border-white/30 whitespace-nowrap active:scale-95 transition">
      Buka Chrome ↗
    </button>
  </div>

  <!-- Floating Toast Notification Bar Bagi Admin -->
  <div id="adminToastContainer" class="fixed top-4 right-4 left-4 sm:left-auto sm:right-6 sm:w-96 z-50 pointer-events-none space-y-2"></div>

  <!-- Ambient Glow Background -->
  <div class="fixed -top-40 -left-40 w-80 sm:w-96 h-80 sm:h-96 bg-orange-600/20 rounded-full blur-[120px] pointer-events-none"></div>
  <div class="fixed top-1/2 -right-40 w-80 sm:w-96 h-80 sm:h-96 bg-orange-500/10 rounded-full blur-[150px] pointer-events-none"></div>

  <!-- HEADER NAVIGASI -->
  <header class="sticky top-0 z-40 border-b border-white/10 bg-[#0B0B0E]/85 backdrop-blur-md">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-3">
      
      <!-- LOGO ZEQIDAS DETAIL -->
      <div class="flex items-center gap-2.5 sm:gap-3">
        <img src="https://i.postimg.cc/50JkSRFd/icon-Katalogue.png" alt="ZEQIDAS DETAIL" class="w-10 h-10 object-contain rounded-xl shadow-lg shadow-orange-500/20 shrink-0" onerror="this.src='https://placehold.co/100x100/ea580c/ffffff?text=ZD'">
        <div>
          <span class="text-lg sm:text-xl font-extrabold tracking-wider text-white block leading-none">ZEQIDAS<span class="text-orange-500">DETAIL</span></span>
          <span class="text-[10px] text-zinc-400 uppercase tracking-widest font-semibold block mt-0.5">Katalog & Tempahan</span>
        </div>
      </div>

      <!-- TOGGLE MOD (Pelanggan vs Admin) -->
      <div class="bg-white/5 border border-white/10 p-1 rounded-xl flex items-center gap-1">
        <button id="btnCustomerView" onclick="switchView('customer')" class="px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition bg-orange-600 text-white shadow-md">
          Mod Pelanggan
        </button>
        <button id="btnAdminView" onclick="switchView('admin')" class="px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition text-zinc-400 hover:text-white flex items-center gap-1.5 relative">
          <svg class="w-3.5 h-3.5 opacity-80" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
          <span>Mod Admin</span>
          <span id="headerAdminBadge" class="hidden w-2 h-2 rounded-full bg-orange-500 animate-ping absolute top-1 right-1"></span>
        </button>
      </div>

    </div>
  </header>

  <!-- ========================================================= -->
  <!-- SECTION A: PAPARAN PELANGGAN (CUSTOMER VIEW) -->
  <!-- ========================================================= -->
  <div id="customerSection" class="block">
    
    <!-- Hero / Greeting -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-6 sm:pb-8 text-center relative overflow-hidden">
      <div class="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
        <img src="https://i.postimg.cc/50JkSRFd/icon-Katalogue.png" alt="Watermark Logo" class="w-80 sm:w-[460px] h-80 sm:h-[460px] object-contain opacity-[0.05] select-none" onerror="this.style.display='none'">
      </div>

      <div class="relative z-10">
        <span class="text-[11px] sm:text-xs font-extrabold uppercase tracking-widest text-orange-400 bg-orange-500/10 px-4 py-1.5 rounded-full border border-orange-500/30 inline-block mb-6 shadow-[0_0_15px_rgba(255,107,0,0.2)]">
          SELAMAT DATANG KE ZEQIDAS DETAIL SARIKEI
        </span>
        
        <div class="flex flex-col lg:flex-row items-center justify-between gap-6 max-w-6xl mx-auto my-2">
          
          <!-- KIRI: BADGE KACA TERAPUNG -->
          <div class="hidden lg:flex flex-col items-center justify-center glass-card p-4 rounded-2xl animate-border-glow-fast w-48 shrink-0 transform -rotate-3 hover:rotate-0 transition duration-300 shadow-lg">
            <span class="text-amber-400 text-base mb-1 tracking-widest">★★★★★</span>
            <span class="text-xs font-black text-white uppercase tracking-wider text-center leading-snug">100% PREMIUM CARE</span>
            <span class="text-[10px] text-zinc-400 mt-1">★ 5.0 Ulasan Pelanggan</span>
          </div>

          <!-- TENGAH: TAJUK UTAMA -->
          <h1 class="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight text-center flex-1">
            <span class="hero-glow-title text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-300 to-amber-500 block uppercase">
              KEMBALIKAN KILAU,
            </span>
            <span class="hero-glow-title text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-orange-400 to-amber-500 block mt-1 uppercase">
              TINGKATKAN PRESTIJ
            </span>
          </h1>

          <!-- KANAN: SETEM MEMBULAT BERPUTAR -->
          <div class="relative w-32 h-32 sm:w-36 sm:h-36 shrink-0 flex items-center justify-center transform rotate-6 hover:rotate-0 transition duration-300">
            <div class="absolute inset-0 animate-spin-slow pointer-events-none">
              <svg class="w-full h-full" viewBox="0 0 100 100">
                <path id="circlePath" d="M 50, 50 m -35, 0 a 35,35 0 1,1 70,0 a 35,35 0 1,1 -70,0" fill="none" />
                <text class="text-[8.5px] font-black uppercase fill-orange-400">
                  <textPath href="#circlePath" startOffset="0%" textLength="220" lengthAdjust="spacing">
                    ZEQIDAS DETAIL - YOUR CAR BEAUTY EXPERT - 
                  </textPath>
                </text>
              </svg>
            </div>

            <div class="w-20 h-20 sm:w-22 sm:h-22 rounded-full bg-gradient-to-br from-orange-600/40 to-amber-600/40 border-2 border-orange-500/70 backdrop-blur-md flex items-center justify-center text-center p-1.5 shadow-[0_0_25px_rgba(255,107,0,0.5)]">
              <span class="text-[10px] sm:text-[11px] font-black tracking-tighter uppercase leading-none drop-shadow-[0_0_8px_rgba(255,107,0,0.8)]">
                <span class="text-amber-300 block mb-0.5">YOU PADU,</span>
                <span class="text-orange-400 block font-black">YOU BOOK</span>
              </span>
            </div>
          </div>

        </div>

        <p class="text-zinc-400 max-w-2xl mx-auto text-xs sm:text-base leading-relaxed mt-4 px-2">
          Pilih pautan servis pilihan anda, tentukan slot tarikh kesukaan, dan nikmati kemudahan tempahan dalam talian yang selamat dan sepantas kilat.
        </p>
      </div>
    </section>

    <!-- TAB KATEGORI -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6 sm:mb-8">
      <div class="relative flex items-center justify-center max-w-5xl mx-auto gap-2">
        <button id="btnSemuaPakej" onclick="filterCategory('all', this)" class="category-btn px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-lg shadow-orange-600/40 border border-orange-400/50 whitespace-nowrap shrink-0 uppercase tracking-wider">
          SEMUA PAKEJ
        </button>

        <div class="h-6 w-[1px] bg-white/20 shrink-0 mx-0.5"></div>

        <button onclick="scrollCategories(-200)" class="bg-white/10 hover:bg-orange-600 text-white font-black px-3 py-2.5 rounded-xl border border-white/10 transition shrink-0 z-10 shadow-lg active:scale-95">
          ◄
        </button>

        <div id="categoryTabsScroll" class="flex justify-start gap-2 overflow-x-auto pb-1 scrollbar-none scroll-smooth flex-1">
          <div id="categoryTabs" class="flex gap-2"></div>
        </div>

        <button onclick="scrollCategories(200)" class="bg-white/10 hover:bg-orange-600 text-white font-black px-3 py-2.5 rounded-xl border border-white/10 transition shrink-0 z-10 shadow-lg active:scale-95">
          ►
        </button>
      </div>
    </section>

    <!-- PAPARAN KATALOG PAKEJ -->
    <main class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-12 sm:mb-16">
      <div id="serviceListView" class="block space-y-3 max-w-5xl mx-auto"></div>
      <div id="serviceGridView" class="hidden grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"></div>
    </main>

    <!-- ULASAN PELANGGAN -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-16">
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <h2 class="text-xl sm:text-2xl font-bold text-white">Ulasan Pelanggan</h2>
          <p class="text-xs text-zinc-400 mt-0.5">Prestasi dan kepuasan pemilik kenderaan di Sarikei yang telah mencuba servis kami</p>
        </div>

        <div class="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <select id="reviewSortSelect" onchange="changeReviewSort(this.value)" class="bg-[#16161D] border border-white/10 text-zinc-300 text-xs font-semibold px-3 py-2 rounded-xl focus:outline-none focus:border-orange-500">
            <option value="latest">Terkini</option>
            <option value="older">Terlama</option>
          </select>

          <button onclick="openAddReviewModal()" class="animate-fast-glow bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-extrabold text-xs px-4 sm:px-5 py-2.5 rounded-xl transition shadow-lg flex items-center gap-1.5 border border-orange-400/40 whitespace-nowrap">
            <span class="text-base">+</span> Tulis Ulasan
          </button>
        </div>
      </div>

      <div id="reviewsList" class="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6"></div>

      <div id="reviewPaginationControls" class="flex items-center justify-center gap-4 mt-8 hidden">
        <button id="btnPrevReview" onclick="changeReviewPage(-1)" class="bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold px-4 py-2 rounded-xl text-zinc-300 transition disabled:opacity-30 disabled:cursor-not-allowed">
          ◄ Sebelumnya
        </button>
        <span id="reviewPageIndicator" class="text-xs text-zinc-400 font-semibold">Halaman 1 daripada 1</span>
        <button id="btnNextReview" onclick="changeReviewPage(1)" class="bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold px-4 py-2 rounded-xl text-zinc-300 transition disabled:opacity-30 disabled:cursor-not-allowed">
          Seterusnya ►
        </button>
      </div>
    </section>

    <!-- FOOTER -->
    <footer class="mt-16 sm:mt-24 border-t border-white/10 pt-8 pb-12">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div class="text-left text-xs text-zinc-400 space-y-1">
          <p class="font-black text-orange-400 tracking-wider">ZEQIDAS DETAIL SARIKEI</p>
          <p>NO 83B, JALAN MASJID LAMA,</p>
          <p>96100 SARIKEI, SARAWAK.</p>
          <p class="text-amber-400 font-bold pt-1">📞 016 743 6125 (Untuk Pertanyaan)</p>
        </div>

        <div class="text-left sm:text-right text-xs text-zinc-500">
          <p class="font-extrabold text-zinc-300 flex items-center sm:justify-end gap-1 mb-1">
            <span class="text-orange-500">©</span> Hak Cipta Terpelihara
          </p>
          <p class="text-[11px] text-zinc-500">Dibangunkan untuk Zeqidas Detail Sarikei</p>
        </div>
      </div>
    </footer>

  </div>


  <!-- ========================================================= -->
  <!-- SECTION B: PAPARAN ADMIN (ADMIN DASHBOARD VIEW) -->
  <!-- ========================================================= -->
  <div id="adminSection" class="hidden max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
    
    <!-- Tajuk Admin & Bar Notifikasi -->
    <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-white/10 mb-6 gap-4">
      <div>
        <div class="flex items-center gap-2 mb-1">
          <h1 class="text-2xl sm:text-3xl font-bold text-white">Panel Pengurusan Zeqidas Detail</h1>
          <span class="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse" title="Sistem Realtime Aktif"></span>
        </div>
        <p class="text-xs text-zinc-400">Pantau tempahan masuk secara langsung, salin maklumat staf & urus katalog.</p>
      </div>
      <div class="flex gap-2 items-center flex-wrap">
        <button id="btnEnableNotifications" onclick="enableAdminNotifications()" class="bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5">
          🔔 <span id="notificationStatusText">Aktifkan Notifikasi Fon</span>
        </button>
        <button onclick="adminLogout()" class="bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 px-3 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5">
          🔒 Log Keluar
        </button>
        <button onclick="openAddPackageModal()" class="bg-orange-600 hover:bg-orange-500 text-white px-4 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-orange-600/30">
          + Tambah Pakej
        </button>
      </div>
    </div>

    <!-- 1. SENARAI TEMPAHAN BAGI BULAN DIPILIH (DI ATAS SEKALI DENGAN ACCORDION & SALIN WA/TG) -->
    <div class="glass-card rounded-2xl p-5 sm:p-6 mb-8 border-orange-500/40 shadow-xl shadow-orange-950/20">
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-white/10 mb-4">
        <div>
          <h3 class="text-lg font-black text-white flex items-center gap-2">
            <span>📋</span> <span id="adminBookingsTableTitle">Senarai Tempahan Bagi Bulan Dipilih</span>
          </h3>
          <p class="text-xs text-zinc-400 mt-0.5">Klik pada baris tempahan untuk buka dropdown maklumat penuh & salin info staf.</p>
        </div>

        <div class="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
          <div class="flex items-center gap-1.5">
            <label class="text-xs text-zinc-400 font-medium">Bulan:</label>
            <select id="monthlyFilterSelect" onchange="updateMonthlyAnalytics()" class="bg-[#16161D] border border-orange-500/40 text-orange-400 text-xs font-bold px-3 py-2 rounded-xl focus:outline-none">
            </select>
          </div>
          <button onclick="fetchBookingsFromSupabase(true)" class="bg-white/5 hover:bg-white/10 text-zinc-300 text-xs px-3 py-2 rounded-xl border border-white/10 font-bold transition flex items-center gap-1">
            🔄 Refresh
          </button>
        </div>
      </div>
      
      <div id="adminBookingsAccordionList" class="space-y-3"></div>
    </div>

    <!-- 2. RINGKASAN & ANALISIS BULANAN -->
    <div class="glass-card rounded-2xl p-5 sm:p-6 mb-8">
      <div class="mb-4 pb-3 border-b border-white/10">
        <h3 class="text-lg font-bold text-white flex items-center gap-2">
          📊 Ringkasan & Analisis Bulanan
        </h3>
        <p class="text-xs text-zinc-400 mt-0.5">Rumusan nilai jualan dan statistik kategori servis bagi bulan terpilih.</p>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
        <div class="space-y-4">
          <div class="glass-card p-5 rounded-2xl border-l-4 border-orange-500">
            <span class="text-xs text-zinc-400 block mb-1">Jumlah Nilai Tempahan (Bulan Ini)</span>
            <span id="monthlySalesVal" class="text-3xl font-black text-orange-400">RM 0.00</span>
          </div>

          <div class="glass-card p-5 rounded-2xl border-l-4 border-amber-500">
            <span class="text-xs text-zinc-400 block mb-1">Jumlah Bilangan Tempahan (Slot)</span>
            <span id="monthlyBookingsCount" class="text-3xl font-black text-white">0 Slot</span>
          </div>

          <div class="glass-card p-5 rounded-2xl border-l-4 border-yellow-500">
            <span class="text-xs text-zinc-400 block mb-1">Purata Ulasan Pelanggan</span>
            <span id="kpiRating" class="text-2xl font-black text-amber-400">★ 5.0 / 5.0</span>
          </div>
        </div>

        <div class="lg:col-span-2 glass-card p-5 rounded-2xl flex flex-col items-center justify-center relative min-h-[280px]">
          <h4 class="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-2 self-start">Pecahan Tempahan Mengikut Kategori</h4>
          <div class="w-full max-w-xs h-64">
            <canvas id="categoryPieChart"></canvas>
          </div>
        </div>
      </div>
    </div>

    <!-- 3. PENGURUSAN, EDIT KANDUNGAN & SUSUNAN PAKEJ -->
    <div class="glass-card rounded-2xl p-5 sm:p-6 mb-8 border-orange-500/30">
      <h3 class="text-lg font-bold text-white mb-2 flex items-center gap-2">
        ✏️ Pengurusan, Edit Kandungan & Susunan Kedudukan Pakej
      </h3>
      <p class="text-xs text-zinc-400 mb-4">Gunakan butang <b>▲ Naik</b> atau <b>▼ Turun</b> untuk menyusun kedudukan pakej servis yang akan dipaparkan kepada pelanggan.</p>
      <div id="adminPackagesList" class="space-y-3"></div>
    </div>

    <!-- 4. PENGURUSAN & PADAM/BALAS ULASAN PELANGGAN -->
    <div class="glass-card rounded-2xl p-5 sm:p-6 mb-8 border-orange-500/30">
      <h3 class="text-lg font-bold text-white mb-2 flex items-center gap-2">
        💬 Pengurusan, Balas & Padam Ulasan Pelanggan
      </h3>
      <p class="text-xs text-zinc-400 mb-4">Balas ulasan pelanggan atau padam ulasan yang tidak sesuai jika perlu.</p>
      <div id="adminReviewsList" class="space-y-3 max-h-[420px] overflow-y-auto pr-1 custom-scroll"></div>
    </div>

    <!-- 5. PENGURUSAN KATEGORI DINAMIK -->
    <div class="glass-card rounded-2xl p-5 sm:p-6 mb-8 border-orange-500/30">
      <h3 class="text-lg font-bold text-white mb-2 flex items-center gap-2">
        <svg class="w-5 h-5 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/></svg>
        Pengurusan Kategori Servis, Edit ID, Susunan & Padam (Direct Supabase)
      </h3>
      <p class="text-xs text-zinc-400 mb-4">Anda boleh mengubah Kod ID dan Nama Paparan Kategori. Tekan <b>💾 Simpan</b> untuk mengemaskini terus ke Supabase.</p>

      <div id="adminCategoriesList" class="space-y-3 mb-6"></div>

      <div class="bg-white/5 border border-white/10 p-4 rounded-xl">
        <h4 class="text-xs font-bold text-orange-400 uppercase tracking-wider mb-2">+ Tambah Kategori Baharu Ke Supabase</h4>
        <div class="flex flex-col sm:flex-row gap-3">
          <input type="text" id="newCatKey" placeholder="ID/Kod (cth: tinted, ppf)" class="bg-[#16161D] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500 w-full sm:w-1/3">
          <input type="text" id="newCatName" placeholder="Nama Paparan (cth: WINDOWS TINTING)" class="bg-[#16161D] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500 w-full sm:w-1/2 uppercase">
          <button onclick="addNewCategory()" class="bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs px-4 py-2 rounded-xl transition whitespace-nowrap">
            Tambah Kategori
          </button>
        </div>
      </div>
    </div>

  </div>


  <!-- ========================================================= -->
  <!-- MODALS / POP-UP LENGKAP -->
  <!-- ========================================================= -->

  <!-- 0. POPUP LOG MASUK KATA LALUAN ADMIN -->
  <div id="adminLoginModal" class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md hidden">
    <div class="glass-modal max-w-sm w-full rounded-2xl p-5 sm:p-6 relative border border-orange-500/40 shadow-2xl">
      <button onclick="closeAdminLoginModal()" class="absolute top-4 right-4 text-zinc-400 hover:text-white text-lg">✕</button>

      <div class="text-center mb-5">
        <div class="w-12 h-12 rounded-xl bg-orange-600/20 border border-orange-500/40 mx-auto flex items-center justify-center text-2xl mb-2">
          🔐
        </div>
        <h3 class="text-lg font-bold text-white">Log Masuk Admin</h3>
        <p class="text-xs text-zinc-400 mt-0.5">Sila masukkan kata laluan keselamatan untuk mengakses panel pengurusan.</p>
      </div>

      <form onsubmit="handleAdminLogin(event)" class="space-y-4">
        <div>
          <label class="text-xs text-zinc-400 block mb-1 font-semibold">Kata Laluan Admin</label>
          <input id="adminPasswordInput" type="password" required placeholder="Masukkan kata laluan..." class="w-full bg-[#16161D] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500 tracking-wider">
        </div>

        <div class="pt-2 flex justify-end gap-2">
          <button type="button" onclick="closeAdminLoginModal()" class="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white">Batal</button>
          <button type="submit" class="bg-orange-600 hover:bg-orange-500 text-white px-5 py-2.5 rounded-xl font-bold text-xs transition shadow-lg shadow-orange-600/30">
            Log Masuk
          </button>
        </div>
      </form>
    </div>
  </div>


  <!-- 1. POPUP TEMPAHAN LENGKAP -->
  <div id="bookingModal" class="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-md hidden overflow-y-auto">
    <div class="glass-modal max-w-lg w-full rounded-2xl relative border border-orange-500/30 shadow-2xl flex flex-col max-h-[94vh] my-auto overflow-hidden">
      
      <!-- Sticky Modal Header -->
      <div class="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-[#13131A]/95 shrink-0">
        <div>
          <h3 class="text-base sm:text-lg font-black text-white flex items-center gap-2">
            <span>📅</span> Lengkapkan Maklumat Tempahan
          </h3>
          <p class="text-[11px] text-zinc-400">Pilih saiz kenderaan & isi maklumat slot anda</p>
        </div>
        <button type="button" onclick="closeBookingModal()" class="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-zinc-400 hover:text-white text-base transition">✕</button>
      </div>
      
      <!-- Scrollable Modal Form Body -->
      <form id="bookingForm" onsubmit="handleBookingSubmit(event)" class="flex flex-col flex-1 overflow-hidden">
        
        <div class="p-4 sm:p-6 overflow-y-auto space-y-4 custom-scroll flex-1">
          
          <!-- Pilihan Saiz Kenderaan -->
          <div class="bg-orange-500/10 border border-orange-500/30 p-3.5 rounded-xl">
            <label class="text-xs font-bold text-orange-400 block mb-1.5 flex items-center gap-1.5">
              <span>🚗/🏍️</span> Pilih Saiz Kenderaan / CC Motosikal:
            </label>
            <select id="vehicleSizeSelect" onchange="onVehicleSizeChange()" class="w-full bg-[#16161D] border border-orange-500/50 text-white font-bold text-xs sm:text-sm px-3 py-2.5 rounded-xl focus:outline-none focus:border-orange-500 shadow-inner">
            </select>
          </div>
          
          <!-- Senarai Pakej Dipilih -->
          <div class="space-y-2">
            <label id="cartCountHeader" class="text-xs font-bold text-orange-400 uppercase tracking-wider block">Pakej Dipilih (1):</label>
            <div id="modalCartList" class="space-y-2"></div>
          </div>

          <!-- Tambah Pakej Tambahan -->
          <div class="pt-2 border-t border-white/10">
            <label class="text-[11px] text-zinc-400 block mb-1">Tambah servis lain serentak:</label>
            <div class="flex items-center gap-2">
              <select id="extraPackageSelect" class="bg-[#16161D] border border-white/10 text-xs text-white rounded-xl px-3 py-2.5 flex-1 min-w-0 focus:outline-none focus:border-orange-500 truncate">
              </select>
              <button type="button" onclick="addExtraPackageToCart()" class="shrink-0 bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs px-3.5 py-2.5 rounded-xl transition shadow whitespace-nowrap active:scale-95">
                + Tambah
              </button>
            </div>
          </div>

          <!-- Maklumat Pelanggan -->
          <div class="space-y-3 pt-2 border-t border-white/10">
            <div>
              <label class="text-xs text-zinc-400 block mb-1 font-semibold">Nama Penuh</label>
              <input id="bookCustomerName" type="text" required placeholder="Contoh: Ahmad Albab" class="w-full bg-[#16161D] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-orange-500">
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="text-xs text-zinc-400 block mb-1 font-semibold">Nombor WhatsApp</label>
                <input id="bookWhatsapp" type="tel" required placeholder="Contoh: 0123456789" class="w-full bg-[#16161D] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-orange-500">
              </div>
              <div>
                <label class="text-xs text-zinc-400 block mb-1 font-semibold">Alamat E-mel</label>
                <input id="bookEmail" type="email" required placeholder="Contoh: ahmad@gmail.com" class="w-full bg-[#16161D] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-orange-500">
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="text-xs text-zinc-400 block mb-1 font-semibold">Model Kenderaan</label>
                <input id="bookVehicleModel" type="text" required placeholder="Contoh: Honda Civic FE / Yamaha MT09" class="w-full bg-[#16161D] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-orange-500">
              </div>
              <div>
                <label class="text-xs text-zinc-400 block mb-1 font-semibold">Nombor Plat</label>
                <input id="bookPlateNumber" type="text" required placeholder="Contoh: VXX 1234" class="w-full bg-[#16161D] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-orange-500 uppercase">
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="text-xs text-zinc-400 block mb-1 font-semibold">Pilih Tarikh Slot</label>
                <input id="bookDate" type="date" required class="w-full bg-[#16161D] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-orange-500">
              </div>

              <div>
                <label class="text-xs text-zinc-400 block mb-1 font-semibold">Pilih Masa Slot</label>
                <select id="bookSlotTime" class="w-full bg-[#16161D] border border-white/10 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white focus:outline-none focus:border-orange-500">
                  <option value="09:00 AM">09:00 AM</option>
                  <option value="10:00 AM">10:00 AM</option>
                  <option value="11:00 AM">11:00 AM</option>
                  <option value="12:00 PM">12:00 PM</option>
                  <option value="01:00 PM">01:00 PM</option>
                  <option value="02:00 PM">02:00 PM</option>
                  <option value="03:00 PM">03:00 PM</option>
                  <option value="04:00 PM">04:00 PM</option>
                </select>
              </div>
            </div>
          </div>

          <!-- Kaedah Bayaran Gateway -->
          <div class="pt-2 border-t border-white/10">
            <label class="text-xs text-zinc-400 block mb-2 font-semibold">Kaedah Bayaran Gateway</label>
            <div class="space-y-2">
              <label class="flex items-center justify-between p-3 rounded-xl bg-orange-500/10 border border-orange-500/30 cursor-pointer">
                <div class="flex items-center gap-2.5">
                  <input type="radio" name="payment_type" value="full" checked onchange="updatePaymentCalculation()" class="accent-orange-500 w-4 h-4">
                  <span class="text-xs sm:text-sm font-bold text-white">ToyyibPay (Bayaran Penuh FPX)</span>
                </div>
                <span class="text-[10px] text-orange-400 font-bold bg-orange-500/20 px-2 py-0.5 rounded">100% Penuh</span>
              </label>

              <div class="p-3 rounded-xl bg-white/5 border border-white/10 space-y-2.5">
                <label class="flex items-center justify-between cursor-pointer">
                  <div class="flex items-center gap-2.5">
                    <input type="radio" name="payment_type" value="deposit" onchange="updatePaymentCalculation()" class="accent-orange-500 w-4 h-4">
                    <span class="text-xs sm:text-sm font-bold text-white">Deposit Tempatan</span>
                  </div>
                  <span class="text-[10px] text-amber-400 font-bold bg-amber-500/20 px-2 py-0.5 rounded">Bayar Baki Di Studio</span>
                </label>

                <div id="depositDropdownContainer" class="hidden pt-2.5 border-t border-white/10">
                  <div class="flex items-center justify-between gap-2">
                    <label class="text-xs text-zinc-400">Pilih Jumlah Deposit:</label>
                    <select id="depositAmountSelect" onchange="updatePaymentCalculation()" class="bg-[#16161D] border border-orange-500/40 text-orange-400 text-xs font-bold px-3 py-1.5 rounded-lg focus:outline-none">
                      <option value="20">RM 20.00</option>
                      <option value="50" selected>RM 50.00</option>
                      <option value="100">RM 100.00</option>
                      <option value="200">RM 200.00</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>

        <!-- Sticky Modal Footer -->
        <div class="px-5 py-4 border-t border-white/10 bg-[#13131A]/95 flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 shrink-0">
          <div class="flex justify-between sm:block items-center">
            <div>
              <span class="text-[10px] text-zinc-400 block leading-none mb-0.5">Jumlah Perlu Dibayar Sekarang</span>
              <span id="modalPayableNow" class="text-xl sm:text-2xl font-black text-orange-400">RM 0.00</span>
            </div>
            
            <div id="studioBalanceNotice" class="text-[11px] text-amber-400 font-extrabold hidden sm:mt-0.5">
              Baki bayar di studio: RM 0.00
            </div>
          </div>

          <div class="flex items-center gap-2 justify-end">
            <button type="button" onclick="closeBookingModal()" class="w-1/3 sm:w-auto px-4 py-2.5 rounded-xl text-xs font-bold text-zinc-400 hover:text-white hover:bg-white/10 border border-white/10 transition text-center">
              Batal
            </button>
            <button type="submit" id="btnSubmitBooking" class="w-2/3 sm:w-auto bg-orange-600 hover:bg-orange-500 text-white px-5 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm shadow-lg shadow-orange-600/40 transition whitespace-nowrap text-center">
              Sahkan & Bayar
            </button>
          </div>
        </div>

      </form>
    </div>
  </div>


  <!-- 2. POPUP BALAS ULASAN PELANGGAN -->
  <div id="replyReviewModal" class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm hidden">
    <div class="glass-modal max-w-md w-full rounded-2xl p-5 sm:p-6 relative border border-white/10">
      <button onclick="closeReplyReviewModal()" class="absolute top-4 right-4 text-zinc-400 hover:text-white text-lg">✕</button>
      <h3 class="text-xl font-bold text-white mb-1">Balas Ulasan Pelanggan</h3>
      <p id="replyModalCustomerInfo" class="text-xs text-orange-400 font-bold mb-3">-</p>

      <form onsubmit="handleSaveReviewReply(event)" class="space-y-4">
        <input type="hidden" id="replyReviewId">
        
        <div>
          <label class="text-[11px] text-zinc-400 block mb-1">Ulasan Asal Pelanggan:</label>
          <p id="replyModalCustomerComment" class="text-xs text-zinc-300 italic bg-white/5 p-3 rounded-xl border border-white/10 mb-3 leading-relaxed">-</p>

          <label class="text-xs text-zinc-400 block mb-1 font-bold text-orange-400">Balasan Anda (Zeqidas Detail):</label>
          <textarea id="replyText" rows="3" required placeholder="Taip jawapan balasan rasmi anda untuk ulasan ini..." class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500"></textarea>
        </div>

        <div class="pt-2 flex justify-end gap-2">
          <button type="button" onclick="closeReplyReviewModal()" class="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white">Batal</button>
          <button type="submit" class="bg-orange-600 hover:bg-orange-500 text-white px-5 py-2.5 rounded-xl font-bold text-xs transition shadow-lg shadow-orange-600/30">
            Hantar Balasan
          </button>
        </div>
      </form>
    </div>
  </div>


  <!-- 3. POPUP EDIT PAKEJ KANDUNGAN -->
  <div id="editPackageModal" class="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm hidden overflow-y-auto">
    <div class="glass-modal max-w-xl w-full rounded-2xl relative border border-white/10 my-auto flex flex-col max-h-[92vh] overflow-hidden">
      <div class="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-[#13131A]/95 shrink-0">
        <div>
          <h3 class="text-base sm:text-lg font-bold text-white">Edit Kandungan & Harga Pakej</h3>
          <p class="text-xs text-orange-400 font-semibold">Tetapkan harga khusus mengikut saiz kereta & CC motosikal</p>
        </div>
        <button onclick="closeEditPackageModal()" class="text-zinc-400 hover:text-white text-lg">✕</button>
      </div>

      <form onsubmit="handleEditPackageSubmit(event)" class="flex flex-col flex-1 overflow-hidden">
        <input type="hidden" id="editPkgId">

        <div class="p-5 sm:p-6 overflow-y-auto space-y-4 custom-scroll flex-1">
          <div>
            <label class="text-xs text-zinc-400 block mb-1">Nama Pakej</label>
            <input id="editPkgTitle" type="text" required class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500 font-bold">
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="text-xs text-zinc-400 block mb-1">Kategori</label>
              <select id="editPkgCategorySelect" class="w-full bg-[#16161D] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500">
              </select>
            </div>
            <div>
              <label class="text-xs text-zinc-400 block mb-1">Harga Asas / Default (RM)</label>
              <input id="editPkgPrice" type="number" step="0.01" required class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500 font-bold">
            </div>
          </div>

          <div>
            <label class="text-xs text-zinc-400 block mb-1">Anggaran Masa</label>
            <input id="editPkgDuration" type="text" required class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500">
          </div>

          <div>
            <label class="text-xs text-zinc-400 block mb-1">Penerangan Pakej</label>
            <textarea id="editPkgDesc" rows="2" required class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-orange-500"></textarea>
          </div>

          <div class="bg-white/5 border border-white/10 p-3.5 rounded-xl space-y-3">
            <label class="text-xs text-amber-400 font-extrabold block">🚘/🏍️ Tetapkan Harga Mengikut Saiz & CC (RM):</label>
            
            <div>
              <span class="text-[11px] font-bold text-orange-400 block mb-1.5">🚗 Kategori Kereta:</span>
              <div id="editCarPricesContainer" class="grid grid-cols-2 sm:grid-cols-3 gap-2"></div>
            </div>

            <div class="pt-2 border-t border-white/10">
              <span class="text-[11px] font-bold text-amber-400 block mb-1.5">🏍️ Kategori Motosikal (CC):</span>
              <div id="editBikePricesContainer" class="grid grid-cols-2 sm:grid-cols-2 gap-2"></div>
            </div>
          </div>

          <div class="bg-white/5 border border-white/10 p-3.5 rounded-xl space-y-3">
            <label class="text-xs text-amber-400 font-bold block">📄 Pilihan Gambar Katalog Servis</label>
            
            <div>
              <span class="text-[11px] text-zinc-300 block mb-1">Option A: Tampal URL Gambar (Contoh: PostImage)</span>
              <input id="editPkgCatalogUrlInput" type="url" placeholder="https://i.postimg.cc/xxxx/gambar.png" class="w-full bg-[#16161D] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500">
            </div>

            <div class="relative flex py-0.5 items-center">
              <div class="flex-grow border-t border-white/10"></div>
              <span class="flex-shrink mx-2 text-[10px] text-zinc-500 uppercase font-bold">ATAU</span>
              <div class="flex-grow border-t border-white/10"></div>
            </div>

            <div>
              <span class="text-[11px] text-zinc-300 block mb-1">Option B: Muat Naik Gambar JPG / PNG dari Laptop/Fon</span>
              <input id="editPkgCatalogFile" type="file" accept="image/jpeg,image/png" class="w-full bg-[#16161D] border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-orange-500">
            </div>
          </div>
        </div>

        <div class="p-4 border-t border-white/10 bg-[#13131A]/95 flex justify-end gap-3 shrink-0">
          <button type="button" onclick="closeEditPackageModal()" class="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white">Batal</button>
          <button type="submit" class="bg-orange-600 hover:bg-orange-500 text-white px-5 py-2.5 rounded-xl font-bold text-xs transition shadow-lg shadow-orange-600/30">
            Simpan Perubahan
          </button>
        </div>
      </form>
    </div>
  </div>


  <!-- 4. POPUP TAMBAH PAKEJ BAHARU -->
  <div id="addPackageModal" class="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-sm hidden overflow-y-auto">
    <div class="glass-modal max-w-xl w-full rounded-2xl relative border border-white/10 my-auto flex flex-col max-h-[92vh] overflow-hidden">
      <div class="px-5 py-4 border-b border-white/10 flex items-center justify-between bg-[#13131A]/95 shrink-0">
        <div>
          <h3 class="text-base sm:text-lg font-bold text-white">Tambah Pakej Baharu</h3>
          <p class="text-xs text-zinc-400">Kemaskini katalog servis untuk dipaparkan kepada pelanggan</p>
        </div>
        <button onclick="closeAddPackageModal()" class="text-zinc-400 hover:text-white text-lg">✕</button>
      </div>

      <form onsubmit="handleAddPackage(event)" class="flex flex-col flex-1 overflow-hidden">
        <div class="p-5 sm:p-6 overflow-y-auto space-y-4 custom-scroll flex-1">
          <div>
            <label class="text-xs text-zinc-400 block mb-1">Nama Pakej</label>
            <input id="pkgTitle" type="text" required placeholder="Contoh: Interior Steam Sanitation" class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500">
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="text-xs text-zinc-400 block mb-1">Kategori</label>
              <select id="pkgCategorySelect" class="w-full bg-[#16161D] border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500">
              </select>
            </div>
            <div>
              <label class="text-xs text-zinc-400 block mb-1">Harga Asas / Default (RM)</label>
              <input id="pkgPrice" type="number" step="0.01" required placeholder="150.00" class="w-full bg-white/5 border border-white/10 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500">
            </div>
          </div>

          <div>
            <label class="text-xs text-zinc-400 block mb-1">Anggaran Masa</label>
            <input id="pkgDuration" type="text" required placeholder="Contoh: 2 Jam" class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-orange-500">
          </div>

          <div>
            <label class="text-xs text-zinc-400 block mb-1">Penerangan Pakej</label>
            <textarea id="pkgDesc" rows="2" required placeholder="Penerangan ringkas..." class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-orange-500"></textarea>
          </div>

          <div class="bg-white/5 border border-white/10 p-3.5 rounded-xl space-y-3">
            <label class="text-xs text-amber-400 font-extrabold block">🚘/🏍️ Tetapkan Harga Mengikut Saiz & CC (RM):</label>
            
            <div>
              <span class="text-[11px] font-bold text-orange-400 block mb-1.5">🚗 Kategori Kereta:</span>
              <div id="addCarPricesContainer" class="grid grid-cols-2 sm:grid-cols-3 gap-2"></div>
            </div>

            <div class="pt-2 border-t border-white/10">
              <span class="text-[11px] font-bold text-amber-400 block mb-1.5">🏍️ Kategori Motosikal (CC):</span>
              <div id="addBikePricesContainer" class="grid grid-cols-2 sm:grid-cols-2 gap-2"></div>
            </div>
          </div>

          <div class="bg-white/5 border border-white/10 p-3 rounded-xl space-y-3">
            <label class="text-xs text-amber-400 font-bold block">📄 Pilihan Gambar Katalog (Opsyenal)</label>
            
            <div>
              <span class="text-[11px] text-zinc-300 block mb-1">Pilihan A: Tampal URL Gambar (Contoh: PostImage)</span>
              <input id="pkgCatalogUrlInput" type="url" placeholder="https://i.postimg.cc/xxxx/gambar.png" class="w-full bg-[#16161D] border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-orange-500">
            </div>

            <div class="relative flex py-0.5 items-center">
              <div class="flex-grow border-t border-white/10"></div>
              <span class="flex-shrink mx-2 text-[10px] text-zinc-500 uppercase font-bold">ATAU</span>
              <div class="flex-grow border-t border-white/10"></div>
            </div>

            <div>
              <span class="text-[11px] text-zinc-300 block mb-1">Pilihan B: Muat Naik Gambar JPG / PNG dari Laptop/Fon</span>
              <input id="pkgCatalogFile" type="file" accept="image/jpeg,image/png" class="w-full bg-[#16161D] border border-white/10 rounded-xl px-3 py-2 text-xs text-zinc-300 focus:outline-none focus:border-orange-500">
            </div>
          </div>
        </div>

        <div class="p-4 border-t border-white/10 bg-[#13131A]/95 flex justify-end gap-3 shrink-0">
          <button type="button" onclick="closeAddPackageModal()" class="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white">Batal</button>
          <button type="submit" class="bg-orange-600 hover:bg-orange-500 text-white px-5 py-2.5 rounded-xl font-bold text-xs transition shadow-lg shadow-orange-600/30">
            Simpan & Terbitkan
          </button>
        </div>
      </form>
    </div>
  </div>


  <!-- 5. POPUP PAPARAN VISUAL KATALOG -->
  <div id="catalogViewerModal" class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md hidden">
    <div class="glass-modal max-w-3xl w-full rounded-2xl p-5 sm:p-6 relative border border-white/10 shadow-2xl my-6 overflow-y-auto max-h-[92vh]">
      <button onclick="closeCatalogViewerModal()" class="absolute top-4 right-4 text-zinc-400 hover:text-white text-lg font-bold z-10">✕</button>
      
      <div class="mb-4">
        <h3 class="text-lg sm:text-xl font-bold text-white">Dokumen & Gambar Katalog</h3>
        <p id="catalogViewerPkgTitle" class="text-xs text-orange-400 font-extrabold mt-0.5">-</p>
      </div>

      <div id="catalogViewerContent" class="flex justify-center items-center bg-black/50 border border-white/10 rounded-xl p-2 min-h-[250px]">
      </div>
    </div>
  </div>


  <!-- 6. POPUP TULIS ULASAN -->
  <div id="addReviewModal" class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm hidden">
    <div class="glass-modal max-w-md w-full rounded-2xl p-5 sm:p-6 relative border border-white/10">
      <button onclick="closeAddReviewModal()" class="absolute top-4 right-4 text-zinc-400 hover:text-white text-lg">✕</button>
      <h3 class="text-xl font-bold text-white mb-1">Tulis Ulasan Anda</h3>
      <p class="text-xs text-zinc-400 mb-6">Kongsi pengalaman anda bersama Zeqidas Detail Sarikei</p>

      <form onsubmit="handleAddReview(event)" class="space-y-4">
        <div>
          <label class="text-xs text-zinc-400 block mb-1">Nama Anda</label>
          <input id="revName" type="text" required placeholder="Contoh: Rizal" class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-orange-500">
        </div>
        <div>
          <label class="text-xs text-zinc-400 block mb-1">Model Kenderaan</label>
          <input id="revVehicle" type="text" required placeholder="Contoh: Toyota Yaris / Yamaha MT-09" class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-orange-500">
        </div>
        <div>
          <label class="text-xs text-zinc-400 block mb-1">Tahap Kepuasan</label>
          <select id="revRating" class="w-full bg-[#16161D] border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-orange-500">
            <option value="5">★★★★★ (5/5) Sangat Cemerlang</option>
            <option value="4">★★★★☆ (4/5) Bagus</option>
            <option value="3">★★★☆☆ (3/5) Memuaskan / Sederhana</option>
            <option value="2">★★☆☆☆ (2/5) Boleh Diperbaiki</option>
            <option value="1">★☆☆☆☆ (1/5) Kurang Memuaskan</option>
          </select>
        </div>
        <div>
          <label class="text-xs text-zinc-400 block mb-1">Ulasan</label>
          <textarea id="revComment" rows="3" required placeholder="Taip maklum balas anda..." class="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-orange-500"></textarea>
        </div>
        <button type="submit" class="w-full bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white py-3 rounded-xl font-bold text-sm transition shadow-lg">Hantar Ulasan</button>
      </form>
    </div>
  </div>


  <!-- ========================================================= -->
  <!-- LOGIK JAVASCRIPT LENGKAP -->
  <!-- ========================================================= -->
  <script>
    // =========================================================
    // 🔑 MASUKKAN MAKLUMAT SUPABASE BAHARU ANDA DI SINI:
    // =========================================================
    const SUPABASE_URL = 'https://mrkxicahuhhwchdyrpoh.supabase.co'; 
    const SUPABASE_ANON_KEY = 'sb_publishable_KZHnLL61FDXs7X01SeSQmA_T_4nUDyZ'; 
    
    // Inisialisasi Supabase Client kalis-WebView
    let _supabase = null;
    try {
      if (SUPABASE_URL && SUPABASE_URL.startsWith('http')) {
        _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
          auth: { persistSession: true, autoRefreshToken: true },
          realtime: { timeout: 8000 }
        });
      }
    } catch(e) {
      console.warn("Supabase client init:", e);
    }

    // KATA LALUAN RASMI ADMIN
    const ADMIN_PASSWORD = 'zeqidasmaster87';
    let isAdminLoggedIn = false;
    try {
      isAdminLoggedIn = sessionStorage.getItem('zeqidas_admin_auth') === 'true';
    } catch(e){}
    
    let unreadNewBookingsCount = 0;
    let realtimeChannel = null;

    const CAR_SIZES = [
      'Compact (S)', 'Compact (L)',
      'Sedan (S)', 'Sedan (M)', 'Sedan (L)',
      '4WD',
      'SUV/MPV (S)', 'SUV/MPV (M)', 'SUV/MPV (L)'
    ];

    const BIKE_CC_SIZES = [
      'Motosikal (Bawah 200cc)',
      'Motosikal (Atas 200cc)',
      'Motosikal (Atas 500cc)',
      'Motosikal (Atas 900cc)'
    ];

    const VEHICLE_SIZES = [...CAR_SIZES, ...BIKE_CC_SIZES];

    // Data Pakej Sandaran Sedia Ada
    let allPackagesData = [
      { id: 1, title: 'Standard Wash', category: 'wash', price: 27.00, duration: '30 Minit', description: 'Includes : Standard Exterior Wash, Interior / Carpet Vacuum, Dashboard Wipe & Tire Shine.' },
      { id: 2, title: 'Special Wash', category: 'wash', price: 40.00, duration: '45 Minit', description: 'Includes : Standard Wash + Engine Bay Clean, Hydrophobic Coating Wax & Rim Decontamination.' },
      { id: 3, title: '1-Step Paint Enhancement', category: 'polish', price: 180.00, duration: '2 - 3 Jam', description: 'Mengembalikan kilau warna kenderaan, membuang kotoran degil & calar-calar halus ringan.' },
      { id: 4, title: 'Interior Deep Sanitation', category: 'interior', price: 150.00, duration: '2 Jam', description: 'Pembersihan mendalam kusyen/karpet menggunakan mesin wap panas & rawatan anti-bakteria nano mist.' }
    ];
    let allBookingsData = [];
    let allReviewsData = [];
    let currentCategoryFilter = 'all';
    let pieChartInstance = null;
    let selectedVehicleSize = 'Sedan (M)';

    // State Troli Tempahan Multi-Pakej
    let cartPackages = [];

    // State Ulasan
    let reviewCurrentPage = 1;
    const reviewsPerPage = 4;
    let reviewSortOrder = 'latest';

    // Senarai Kategori Dinamik
    let categoriesList = [
      { id: 'wash', name: 'WASH & SPA' },
      { id: 'polish', name: 'PAINT CORRECTION' },
      { id: 'coating', name: 'CERAMIC/GRAPHENE COATING' },
      { id: 'interior', name: 'INTERIOR CLEANSE' }
    ];

    // PEMERIKSAAN PELAYAR TIKTOK / IN-APP BROWSER
    function checkInAppBrowser() {
      const ua = navigator.userAgent || navigator.vendor || window.opera;
      const isTikTok = /musical_ly|bytedance|tiktok/i.test(ua);
      const isAndroid = /android/i.test(ua);
      const isOtherInApp = /FBAN|FBAV|Instagram|Line/i.test(ua);

      if ((isTikTok || isOtherInApp) && isAndroid) {
        const banner = document.getElementById('inAppBrowserBanner');
        if (banner) banner.classList.remove('hidden');
      }
    }

    function openInExternalBrowser() {
      const currentUrl = window.location.href.replace(/^https?:\/\//, '');
      window.location.href = `intent://${currentUrl}#Intent;scheme=https;package=com.android.chrome;end`;
    }

    // Helper timeout selamat untuk Supabase
    async function safeSupabaseQuery(queryPromise, timeoutMs = 6000) {
      let timer = null;
      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('TIMEOUT')), timeoutMs);
      });
      try {
        const result = await Promise.race([queryPromise, timeoutPromise]);
        clearTimeout(timer);
        return result;
      } catch (err) {
        clearTimeout(timer);
        console.warn("Supabase query timeout / fallback:", err);
        return { data: null, error: err };
      }
    }

    document.addEventListener('DOMContentLoaded', () => {
      checkInAppBrowser();
      renderCategoryTabs();
      renderSizePricesInputFields();
      renderVehicleSizeDropdown();
      renderCatalogViews();
      
      // Ambil data dari Supabase jika keys telah dikonfigurasi
      if (_supabase) {
        fetchCategoriesFromSupabase();
        fetchPackagesFromSupabase();
        fetchReviewsFromSupabase();
        
        if (isAdminLoggedIn) {
          fetchBookingsFromSupabase();
          initSupabaseRealtimeBookings();
          updateNotificationButtonUI();
        }
      }
    });

    let lastRefresh = 0;
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && Date.now() - lastRefresh > 10000) {
        lastRefresh = Date.now();
        if (_supabase) {
          fetchCategoriesFromSupabase();
          fetchPackagesFromSupabase();
          fetchReviewsFromSupabase();
          if (isAdminLoggedIn) {
            fetchBookingsFromSupabase();
          }
        }
      }
    });

    // =========================================================
    // 🔔 SISTEM NOTIFIKASI REALTIME (ADMIN SAHAJA)
    // =========================================================
    function playChimeSound() {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        if (ctx.state === 'suspended') ctx.resume();
        
        const now = ctx.currentTime;
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(587.33, now);
        gain1.gain.setValueAtTime(0.3, now);
        gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start(now);
        osc1.stop(now + 0.35);

        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(880, now + 0.15);
        gain2.gain.setValueAtTime(0.4, now + 0.15);
        gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
        osc2.connect(gain2);
        gain2.connect(ctx.destination);
        osc2.start(now + 0.15);
        osc2.stop(now + 0.7);
      } catch (err) {}
    }

    async function enableAdminNotifications() {
      if (!('Notification' in window)) {
        alert('Pelayar anda tidak menyokong Web Notification.');
        return;
      }

      try {
        const perm = await Notification.requestPermission();
        updateNotificationButtonUI();
        if (perm === 'granted') {
          playChimeSound();
          showAdminToast('🔔 Notifikasi Aktif!', 'Anda kini akan menerima amaran setiap kali tempahan baharu masuk.');
        } else {
          alert('Sila benarkan kebenaran notifikasi dalam tetapan pelayar anda.');
        }
      } catch(e){}
    }

    function updateNotificationButtonUI() {
      const statusText = document.getElementById('notificationStatusText');
      if (!statusText) return;
      if ('Notification' in window && Notification.permission === 'granted') {
        statusText.innerText = 'Notifikasi Fon: Aktif ✓';
      } else {
        statusText.innerText = 'Aktifkan Notifikasi Fon';
      }
    }

    function initSupabaseRealtimeBookings() {
      if (!_supabase || realtimeChannel) return;
      try {
        realtimeChannel = _supabase
          .channel('realtime_bookings_channel')
          .on(
            'postgres_changes',
            { event: 'INSERT', schema: 'public', table: 'bookings' },
            (payload) => {
              handleIncomingNewBooking(payload.new);
            }
          )
          .subscribe();
      } catch(e) {
        console.warn("Realtime error:", e);
      }
    }

    function handleIncomingNewBooking(newBooking) {
      fetchBookingsFromSupabase(false);
      if (!isAdminLoggedIn) return;

      unreadNewBookingsCount++;
      if ('setAppBadge' in navigator) {
        try { navigator.setAppBadge(unreadNewBookingsCount); } catch(e){}
      }

      playChimeSound();

      if ('Notification' in window && Notification.permission === 'granted') {
        try {
          new Notification('🚨 Tempahan Baru Masuk! - Zeqidas Detail', {
            body: `${newBooking.customer_name} • ${newBooking.plate_number}\n${newBooking.service_name} (RM ${parseFloat(newBooking.amount).toFixed(2)})`,
            icon: 'https://i.postimg.cc/50JkSRFd/icon-Katalogue.png',
            badge: 'https://i.postimg.cc/50JkSRFd/icon-Katalogue.png'
          });
        } catch (e) {}
      }

      showAdminToast(
        `🚨 Tempahan Baru Masuk!`,
        `<b>${newBooking.customer_name}</b> (${newBooking.plate_number}) - ${newBooking.service_name}`
      );

      const badge = document.getElementById('headerAdminBadge');
      if (badge) badge.classList.remove('hidden');
    }

    function showAdminToast(title, message) {
      const container = document.getElementById('adminToastContainer');
      if (!container) return;

      const toast = document.createElement('div');
      toast.className = "animate-toast pointer-events-auto bg-[#16161D]/95 border-2 border-orange-500 text-white p-4 rounded-2xl shadow-2xl backdrop-blur-md flex items-start gap-3";
      toast.innerHTML = `
        <div class="text-2xl shrink-0">🔔</div>
        <div class="flex-1 text-xs">
          <h4 class="font-black text-orange-400 text-sm mb-0.5">${title}</h4>
          <p class="text-zinc-200 leading-snug">${message}</p>
        </div>
        <button onclick="this.parentElement.remove()" class="text-zinc-400 hover:text-white text-xs font-bold shrink-0">✕</button>
      `;
      container.appendChild(toast);

      setTimeout(() => {
        if (toast.parentElement) toast.remove();
      }, 7000);
    }

    function clearAdminAppBadge() {
      unreadNewBookingsCount = 0;
      if ('clearAppBadge' in navigator) {
        try { navigator.clearAppBadge(); } catch(e){}
      }
      const badge = document.getElementById('headerAdminBadge');
      if (badge) badge.classList.add('hidden');
    }

    // =========================================================
    // 2. LOGIK KATEGORI DIRECT SUPABASE
    // =========================================================
    async function fetchCategoriesFromSupabase() {
      if (!_supabase) return;
      const { data, error } = await safeSupabaseQuery(
        _supabase.from('categories').select('*').order('sort_order', { ascending: true })
      );

      if (!error && data && data.length > 0) {
        categoriesList = data;
      }
      renderCategoryTabs();
      renderAdminCategoriesManager();
      renderPackageCategorySelect();
    }

    async function addNewCategory() {
      if (!_supabase) { alert('Sila masukkan Project URL dan API Key dahulu!'); return; }
      const keyInput = document.getElementById('newCatKey').value.trim().toLowerCase().replace(/\s+/g, '_');
      const nameInput = document.getElementById('newCatName').value.trim().toUpperCase();

      if (!keyInput || !nameInput) {
        alert('Sila isi Kod Kategori dan Nama Paparan!');
        return;
      }

      if (categoriesList.some(c => c.id === keyInput)) {
        alert('Kod Kategori ini sudah wujud!');
        return;
      }

      const nextOrder = categoriesList.length + 1;
      const newCat = { id: keyInput, name: nameInput, sort_order: nextOrder };

      const { error } = await _supabase.from('categories').insert([newCat]);

      if (error) {
        alert('Gagal menambah kategori di Supabase: ' + error.message);
      } else {
        alert(`Kategori baharu "${nameInput}" berjaya ditambah!`);
        document.getElementById('newCatKey').value = '';
        document.getElementById('newCatName').value = '';
        fetchCategoriesFromSupabase();
      }
    }

    async function saveCategoryChanges(oldId) {
      if (!_supabase) return;
      const newIdInput = document.getElementById(`catId_${oldId}`).value.trim().toLowerCase().replace(/\s+/g, '_');
      const newNameInput = document.getElementById(`catName_${oldId}`).value.trim().toUpperCase();

      if (!newIdInput || !newNameInput) {
        alert('ID dan Nama Kategori tidak boleh dibiarkan kosong!');
        return;
      }

      if (oldId !== newIdInput) {
        await _supabase.from('packages').update({ category: newIdInput }).eq('category', oldId);
        const currentCat = categoriesList.find(c => c.id === oldId);
        const sOrder = currentCat ? currentCat.sort_order : 1;
        await _supabase.from('categories').delete().eq('id', oldId);
        await _supabase.from('categories').insert([{ id: newIdInput, name: newNameInput, sort_order: sOrder }]);
      } else {
        await _supabase.from('categories').update({ name: newNameInput }).eq('id', oldId);
      }

      alert('Kategori berjaya dikemaskini!');
      fetchCategoriesFromSupabase();
      fetchPackagesFromSupabase();
    }

    async function deleteCategoryFromSupabase(catId) {
      if (!_supabase) return;
      const cat = categoriesList.find(c => c.id === catId);
      if (!cat) return;

      if (confirm(`Adakah anda pasti mahu memadam kategori "${cat.name}" ini dari Supabase?`)) {
        const { error } = await _supabase.from('categories').delete().eq('id', catId);
        if (error) {
          alert('Gagal memadam kategori: ' + error.message);
        } else {
          alert('Kategori berjaya dipadam!');
          fetchCategoriesFromSupabase();
        }
      }
    }

    async function moveCategory(index, direction) {
      if (!_supabase) return;
      if (direction === -1 && index > 0) {
        const temp = categoriesList[index];
        categoriesList[index] = categoriesList[index - 1];
        categoriesList[index - 1] = temp;
      } else if (direction === 1 && index < categoriesList.length - 1) {
        const temp = categoriesList[index];
        categoriesList[index] = categoriesList[index + 1];
        categoriesList[index + 1] = temp;
      }

      for (let i = 0; i < categoriesList.length; i++) {
        await _supabase.from('categories').update({ sort_order: i + 1 }).eq('id', categoriesList[i].id);
      }

      fetchCategoriesFromSupabase();
    }

    function renderAdminCategoriesManager() {
      const container = document.getElementById('adminCategoriesList');
      if (!container) return;
      container.innerHTML = '';

      categoriesList.forEach((cat, index) => {
        const div = document.createElement('div');
        div.className = "bg-white/5 border border-white/10 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3";
        div.innerHTML = `
          <div class="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label class="text-[10px] text-orange-400 block font-semibold">Kod ID Kategori:</label>
              <input type="text" id="catId_${cat.id}" value="${cat.id}" class="bg-[#16161D] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-white font-mono w-full">
            </div>
            <div>
              <label class="text-[10px] text-orange-400 block font-semibold">Nama Paparan:</label>
              <input type="text" id="catName_${cat.id}" value="${cat.name.toUpperCase()}" class="bg-[#16161D] border border-white/10 rounded-lg px-2.5 py-1 text-xs text-white font-bold uppercase w-full">
            </div>
          </div>
          <div class="flex items-center gap-1.5 self-end sm:self-center shrink-0">
            <button onclick="saveCategoryChanges('${cat.id}')" class="bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs px-3 py-1.5 rounded-lg transition shadow">💾 Simpan</button>
            <button onclick="moveCategory(${index}, -1)" ${index === 0 ? 'disabled' : ''} class="bg-white/5 hover:bg-white/10 disabled:opacity-20 text-xs px-2.5 py-1.5 rounded-lg border border-white/10 font-bold transition">▲</button>
            <button onclick="moveCategory(${index}, 1)" ${index === categoriesList.length - 1 ? 'disabled' : ''} class="bg-white/5 hover:bg-white/10 disabled:opacity-20 text-xs px-2.5 py-1.5 rounded-lg border border-white/10 font-bold transition">▼</button>
            <button onclick="deleteCategoryFromSupabase('${cat.id}')" class="bg-red-500/20 hover:bg-red-500/30 text-red-400 text-xs px-2.5 py-1.5 rounded-lg border border-red-500/30 font-bold transition">🗑️</button>
          </div>
        `;
        container.appendChild(div);
      });
    }

    function renderCategoryTabs() {
      const tabsContainer = document.getElementById('categoryTabs');
      if (!tabsContainer) return;
      let html = '';

      categoriesList.forEach(cat => {
        html += `
          <button onclick="filterCategory('${cat.id}', this)" class="category-btn px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition bg-white/5 text-zinc-300 border border-white/10 hover:text-white hover:bg-white/10 whitespace-nowrap shrink-0 uppercase">
            ${cat.name.toUpperCase()}
          </button>
        `;
      });

      tabsContainer.innerHTML = html;
    }

    function renderPackageCategorySelect() {
      const selects = [document.getElementById('pkgCategorySelect'), document.getElementById('editPkgCategorySelect')];
      selects.forEach(select => {
        if (!select) return;
        select.innerHTML = '';
        categoriesList.forEach(cat => {
          const opt = document.createElement('option');
          opt.value = cat.id;
          opt.innerText = cat.name.toUpperCase();
          select.appendChild(opt);
        });
      });
    }

    function getCategoryName(id) {
      const found = categoriesList.find(c => c.id === id);
      return found ? found.name.toUpperCase() : (id ? id.toUpperCase() : 'SERVIS');
    }

    // =========================================================
    // 3. KAWALAN PAPARAN & LOGIN ADMIN
    // =========================================================
    function openAdminLoginModal() {
      document.getElementById('adminPasswordInput').value = '';
      document.getElementById('adminLoginModal').classList.remove('hidden');
      setTimeout(() => document.getElementById('adminPasswordInput').focus(), 100);
    }

    function closeAdminLoginModal() {
      document.getElementById('adminLoginModal').classList.add('hidden');
    }

    function handleAdminLogin(e) {
      e.preventDefault();
      const inputPass = document.getElementById('adminPasswordInput').value.trim();

      if (inputPass === ADMIN_PASSWORD) {
        isAdminLoggedIn = true;
        try { sessionStorage.setItem('zeqidas_admin_auth', 'true'); } catch(e){}
        closeAdminLoginModal();
        switchView('admin');
        clearAdminAppBadge();
        initSupabaseRealtimeBookings();
        fetchBookingsFromSupabase();
      } else {
        alert('Kata laluan salah! Akses ke Mod Admin ditolak.');
        document.getElementById('adminPasswordInput').value = '';
      }
    }

    function adminLogout() {
      isAdminLoggedIn = false;
      try { sessionStorage.removeItem('zeqidas_admin_auth'); } catch(e){}
      alert('Anda telah log keluar daripada Mod Admin.');
      switchView('customer');
    }

    function switchView(mode) {
      const customerSection = document.getElementById('customerSection');
      const adminSection = document.getElementById('adminSection');
      const btnCustomer = document.getElementById('btnCustomerView');
      const btnAdmin = document.getElementById('btnAdminView');

      if (mode === 'admin') {
        if (!isAdminLoggedIn) {
          openAdminLoginModal();
          return;
        }
        customerSection.classList.add('hidden');
        adminSection.classList.remove('hidden');
        btnAdmin.className = "px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition bg-orange-600 text-white shadow-md flex items-center gap-1.5";
        btnCustomer.className = "px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition text-zinc-400 hover:text-white";
        clearAdminAppBadge();
        setTimeout(updateMonthlyAnalytics, 100);
      } else {
        adminSection.classList.add('hidden');
        customerSection.classList.remove('hidden');
        btnCustomer.className = "px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition bg-orange-600 text-white shadow-md";
        btnAdmin.className = "px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition text-zinc-400 hover:text-white flex items-center gap-1.5";
      }
    }

    function scrollCategories(distance) {
      const container = document.getElementById('categoryTabsScroll');
      if (container) {
        container.scrollBy({ left: distance, behavior: 'smooth' });
      }
    }

    function togglePackageDesc(pkgId) {
      const panel = document.getElementById(`desc_panel_${pkgId}`);
      if (panel) {
        panel.classList.toggle('hidden');
      }
    }

    // =========================================================
    // 4. RENDERING INPUT SAIZ KENDERAAN & CC MOTOSIKAL
    // =========================================================
    function renderSizePricesInputFields() {
      const addCar = document.getElementById('addCarPricesContainer');
      const addBike = document.getElementById('addBikePricesContainer');
      const editCar = document.getElementById('editCarPricesContainer');
      const editBike = document.getElementById('editBikePricesContainer');

      let addCarHtml = '', addBikeHtml = '', editCarHtml = '', editBikeHtml = '';

      CAR_SIZES.forEach(sz => {
        const safeKey = sz.replace(/[^a-zA-Z0-9]/g, '_');
        addCarHtml += `
          <div>
            <label class="text-[10px] text-zinc-400 block mb-0.5 truncate">${sz}</label>
            <input type="number" step="0.01" id="addSize_${safeKey}" placeholder="RM" class="w-full bg-[#16161D] border border-white/10 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-orange-500">
          </div>
        `;
        editCarHtml += `
          <div>
            <label class="text-[10px] text-zinc-400 block mb-0.5 truncate">${sz}</label>
            <input type="number" step="0.01" id="editSize_${safeKey}" placeholder="RM" class="w-full bg-[#16161D] border border-white/10 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-orange-500">
          </div>
        `;
      });

      BIKE_CC_SIZES.forEach(sz => {
        const safeKey = sz.replace(/[^a-zA-Z0-9]/g, '_');
        addBikeHtml += `
          <div>
            <label class="text-[10px] text-amber-400 block mb-0.5 truncate">${sz}</label>
            <input type="number" step="0.01" id="addSize_${safeKey}" placeholder="RM" class="w-full bg-[#16161D] border border-amber-500/30 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-orange-500">
          </div>
        `;
        editBikeHtml += `
          <div>
            <label class="text-[10px] text-amber-400 block mb-0.5 truncate">${sz}</label>
            <input type="number" step="0.01" id="editSize_${safeKey}" placeholder="RM" class="w-full bg-[#16161D] border border-amber-500/30 rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-orange-500">
          </div>
        `;
      });

      if (addCar) addCar.innerHTML = addCarHtml;
      if (addBike) addBike.innerHTML = addBikeHtml;
      if (editCar) editCar.innerHTML = editCarHtml;
      if (editBike) editBike.innerHTML = editBikeHtml;
    }

    function renderVehicleSizeDropdown() {
      const select = document.getElementById('vehicleSizeSelect');
      if (!select) return;
      select.innerHTML = '';

      const optGroupCar = document.createElement('optgroup');
      optGroupCar.label = "🚗 Kategori Kereta";
      CAR_SIZES.forEach(sz => {
        const opt = document.createElement('option');
        opt.value = sz;
        opt.innerText = sz;
        if (sz === selectedVehicleSize) opt.selected = true;
        optGroupCar.appendChild(opt);
      });
      select.appendChild(optGroupCar);

      const optGroupBike = document.createElement('optgroup');
      optGroupBike.label = "🏍️ Kategori Motosikal (CC)";
      BIKE_CC_SIZES.forEach(sz => {
        const opt = document.createElement('option');
        opt.value = sz;
        opt.innerText = sz;
        if (sz === selectedVehicleSize) opt.selected = true;
        optGroupBike.appendChild(opt);
      });
      select.appendChild(optGroupBike);
    }

    function getPackagePriceForSize(pkg, size) {
      if (pkg.size_prices && typeof pkg.size_prices === 'object' && pkg.size_prices[size] !== undefined && pkg.size_prices[size] !== null && pkg.size_prices[size] !== '') {
        return parseFloat(pkg.size_prices[size]);
      }
      return parseFloat(pkg.price) || 0;
    }

    // =========================================================
    // 5. COMPRESS GAMBAR KATALOG
    // =========================================================
    function compressImageFile(file, maxWidth = 1200, quality = 0.65) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);
            resolve(canvas.toDataURL('image/jpeg', quality));
          };
          img.onerror = reject;
          img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    }

    async function processCatalogFile(fileInput) {
      if (!fileInput || !fileInput.files || fileInput.files.length === 0) return null;
      const file = fileInput.files[0];
      if (file.type.startsWith('image/')) {
        return await compressImageFile(file, 1200, 0.65);
      } else if (file.type === 'application/pdf') {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = (e) => resolve(e.target.result);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      }
      return null;
    }

    // =========================================================
    // 6. MUAT & PADAM PAKEJ DARI SUPABASE
    // =========================================================
    async function fetchPackagesFromSupabase() {
      if (!_supabase) return;
      const res = await safeSupabaseQuery(
        _supabase.from('packages').select('*').order('sort_order', { ascending: true }).order('id', { ascending: true })
      );

      if (!res.error && res.data && res.data.length > 0) {
        allPackagesData = res.data;
        allPackagesData.forEach(pkg => {
          if (pkg.category && !categoriesList.some(c => c.id === pkg.category)) {
            const formattedName = pkg.category.replace(/_/g, ' ').toUpperCase();
            categoriesList.push({ id: pkg.category, name: formattedName });
          }
        });
      }

      renderCatalogViews();
      renderAdminPackagesManager();
    }

    async function deletePackageFromSupabase(pkgId) {
      if (!_supabase) return;
      const pkg = allPackagesData.find(p => p.id == pkgId);
      if (!pkg) return;

      if (confirm(`Adakah anda pasti mahu memadam pakej "${pkg.title}" ini? Tindakan ini tidak boleh dibatalkan.`)) {
        const { error } = await _supabase.from('packages').delete().eq('id', pkgId);
        if (error) {
          alert('Gagal memadam pakej: ' + error.message);
        } else {
          alert('Pakej berjaya dipadam!');
          fetchPackagesFromSupabase();
        }
      }
    }

    async function movePackageOrder(index, direction) {
      if (!_supabase) return;
      if (direction === -1 && index > 0) {
        const temp = allPackagesData[index];
        allPackagesData[index] = allPackagesData[index - 1];
        allPackagesData[index - 1] = temp;
      } else if (direction === 1 && index < allPackagesData.length - 1) {
        const temp = allPackagesData[index];
        allPackagesData[index] = allPackagesData[index + 1];
        allPackagesData[index + 1] = temp;
      }

      allPackagesData.forEach((pkg, idx) => {
        pkg.sort_order = idx + 1;
      });

      renderCatalogViews();
      renderAdminPackagesManager();

      for (let i = 0; i < allPackagesData.length; i++) {
        await _supabase.from('packages').update({ sort_order: allPackagesData[i].sort_order }).eq('id', allPackagesData[i].id);
      }
    }

    // =========================================================
    // 7. PENGURUSAN EDIT & PADAM KANDUNGAN PAKEJ
    // =========================================================
    function renderAdminPackagesManager() {
      const container = document.getElementById('adminPackagesList');
      if (!container) return;
      container.innerHTML = '';

      if (allPackagesData.length === 0) {
        container.innerHTML = `<p class="text-zinc-500 text-xs py-2">Belum ada pakej diterbitkan.</p>`;
        return;
      }

      allPackagesData.forEach((pkg, index) => {
        const catName = getCategoryName(pkg.category);
        const hasCatalog = !!pkg.catalog_url;
        const hasCustomSizes = pkg.size_prices && Object.keys(pkg.size_prices).length > 0;

        const div = document.createElement('div');
        div.className = "bg-white/5 border border-white/10 p-3.5 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3";
        div.innerHTML = `
          <div>
            <div class="flex items-center gap-2 mb-1 flex-wrap">
              <span class="text-xs font-mono text-zinc-500">#${index + 1}</span>
              <span class="text-[10px] font-bold uppercase text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded border border-orange-500/20">${catName}</span>
              <span class="text-zinc-400 text-xs font-bold">Harga Asas: RM ${parseFloat(pkg.price).toFixed(2)} (${pkg.duration})</span>
              ${hasCustomSizes ? `<span class="text-[10px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded font-semibold border border-amber-500/20">✓ Harga Saiz Ditetapkan</span>` : ''}
            </div>
            <h4 class="text-sm font-extrabold text-white">${pkg.title}</h4>
            <p class="text-xs text-zinc-400 line-clamp-1 mt-0.5">${pkg.description || ''}</p>
          </div>
          <div class="flex items-center gap-2 self-end sm:self-auto shrink-0 flex-wrap">
            <div class="flex items-center gap-1 mr-2">
              <button onclick="movePackageOrder(${index}, -1)" ${index === 0 ? 'disabled' : ''} class="bg-white/5 hover:bg-white/10 disabled:opacity-20 text-xs px-2 py-1 rounded-lg border border-white/10 font-bold transition">▲</button>
              <button onclick="movePackageOrder(${index}, 1)" ${index === allPackagesData.length - 1 ? 'disabled' : ''} class="bg-white/5 hover:bg-white/10 disabled:opacity-20 text-xs px-2 py-1 rounded-lg border border-white/10 font-bold transition">▼</button>
            </div>

            <button onclick="openCatalogViewer(${pkg.id})" class="${hasCatalog ? 'text-orange-400 border-orange-500/30' : 'text-zinc-600 border-white/5 cursor-not-allowed'} border bg-white/5 hover:bg-white/10 text-xs font-bold px-3 py-1.5 rounded-lg transition">
              📄 Katalog ${hasCatalog ? '✓' : ''}
            </button>
            <button onclick="openEditPackageModal(${pkg.id})" class="bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow transition">
              ✏️ Edit
            </button>
            <button onclick="deletePackageFromSupabase(${pkg.id})" class="bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 text-xs font-bold px-3 py-1.5 rounded-lg transition">
              🗑️ Padam
            </button>
          </div>
        `;
        container.appendChild(div);
      });
    }

    function openEditPackageModal(pkgId) {
      const pkg = allPackagesData.find(p => p.id == pkgId);
      if (!pkg) return;

      document.getElementById('editPkgId').value = pkg.id;
      document.getElementById('editPkgTitle').value = pkg.title;
      document.getElementById('editPkgCategorySelect').value = pkg.category;
      document.getElementById('editPkgPrice').value = pkg.price;
      document.getElementById('editPkgDuration').value = pkg.duration;
      document.getElementById('editPkgDesc').value = pkg.description || '';
      document.getElementById('editPkgCatalogUrlInput').value = pkg.catalog_url && pkg.catalog_url.startsWith('http') ? pkg.catalog_url : '';
      document.getElementById('editPkgCatalogFile').value = '';

      VEHICLE_SIZES.forEach(sz => {
        const safeKey = sz.replace(/[^a-zA-Z0-9]/g, '_');
        const input = document.getElementById(`editSize_${safeKey}`);
        if (input) {
          input.value = (pkg.size_prices && pkg.size_prices[sz] !== undefined) ? pkg.size_prices[sz] : '';
        }
      });

      document.getElementById('editPackageModal').classList.remove('hidden');
    }

    function closeEditPackageModal() {
      document.getElementById('editPackageModal').classList.add('hidden');
    }

    async function handleEditPackageSubmit(e) {
      e.preventDefault();
      if (!_supabase) { alert('Sila masukkan Project URL dan API Key dahulu!'); return; }

      const pkgId = document.getElementById('editPkgId').value;
      const existingPkg = allPackagesData.find(p => p.id == pkgId);
      let catalogDataUrl = existingPkg ? existingPkg.catalog_url : null;

      const urlInput = document.getElementById('editPkgCatalogUrlInput').value.trim();
      const fileInput = document.getElementById('editPkgCatalogFile');

      if (urlInput) {
        catalogDataUrl = urlInput;
      } else if (fileInput && fileInput.files && fileInput.files.length > 0) {
        catalogDataUrl = await processCatalogFile(fileInput);
      }

      const sizePricesObj = {};
      VEHICLE_SIZES.forEach(sz => {
        const safeKey = sz.replace(/[^a-zA-Z0-9]/g, '_');
        const val = document.getElementById(`editSize_${safeKey}`).value;
        if (val !== '' && val !== null && !isNaN(val)) {
          sizePricesObj[sz] = parseFloat(val);
        }
      });

      const updatedPkg = {
        title: document.getElementById('editPkgTitle').value,
        category: document.getElementById('editPkgCategorySelect').value,
        price: parseFloat(document.getElementById('editPkgPrice').value),
        duration: document.getElementById('editPkgDuration').value,
        description: document.getElementById('editPkgDesc').value,
        catalog_url: catalogDataUrl,
        size_prices: sizePricesObj
      };

      const { error } = await _supabase.from('packages').update(updatedPkg).eq('id', pkgId);

      if (error) {
        alert('Gagal mengemaskini pakej: ' + error.message);
      } else {
        alert('Pakej dan tetapan harga saiz berjaya dikemaskini!');
        closeEditPackageModal();
        fetchPackagesFromSupabase();
      }
    }

    // =========================================================
    // 8. PAPARAN KATALOG PELANGGAN
    // =========================================================
    function openBookingModalById(pkgId) {
      const pkg = allPackagesData.find(p => p.id == pkgId);
      if (!pkg) return;
      openBookingModal(pkg);
    }

    function openCatalogViewer(pkgId) {
      const pkg = allPackagesData.find(p => p.id == pkgId);
      if (!pkg || !pkg.catalog_url) {
        alert('Katalog belum dimuat naik oleh admin bagi pakej ini.');
        return;
      }

      document.getElementById('catalogViewerPkgTitle').innerText = pkg.title;
      const container = document.getElementById('catalogViewerContent');
      container.innerHTML = '';

      if (pkg.catalog_url.startsWith('http') || pkg.catalog_url.startsWith('data:image/')) {
        container.innerHTML = `<img src="${pkg.catalog_url}" alt="Katalog" class="max-w-full max-h-[70vh] object-contain rounded-lg shadow-lg">`;
      } else if (pkg.catalog_url.startsWith('data:application/pdf') || pkg.catalog_url.endsWith('.pdf')) {
        container.innerHTML = `
          <div class="w-full text-center space-y-4 py-6">
            <iframe src="${pkg.catalog_url}" class="w-full h-[60vh] rounded-lg border border-white/10"></iframe>
            <a href="${pkg.catalog_url}" download="Katalog_${pkg.title}.pdf" class="inline-block bg-orange-600 hover:bg-orange-500 text-white font-bold text-xs px-5 py-2.5 rounded-xl shadow-lg transition">
              ⬇ Muat Turun Fail PDF Katalog
            </a>
          </div>
        `;
      } else {
        container.innerHTML = `<img src="${pkg.catalog_url}" alt="Katalog" class="max-w-full max-h-[70vh] object-contain rounded-lg shadow-lg">`;
      }

      document.getElementById('catalogViewerModal').classList.remove('hidden');
    }

    function closeCatalogViewerModal() {
      document.getElementById('catalogViewerModal').classList.add('hidden');
    }

    function renderCatalogViews() {
      const listView = document.getElementById('serviceListView');
      const gridView = document.getElementById('serviceGridView');
      if (!listView || !gridView) return;

      listView.innerHTML = '';
      gridView.innerHTML = '';

      if (currentCategoryFilter === 'all') {
        listView.classList.remove('hidden');
        gridView.classList.add('hidden');

        allPackagesData.forEach(pkg => {
          const catDisplayName = getCategoryName(pkg.category);
          const hasCatalog = !!pkg.catalog_url;
          const basePrice = parseFloat(pkg.price) || 0;

          const row = document.createElement('div');
          row.className = "glass-card glass-card-hover rounded-xl p-4 sm:p-5 transition";
          row.innerHTML = `
            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div class="flex-1 cursor-pointer" onclick="togglePackageDesc(${pkg.id})">
                <div class="flex items-center gap-2 mb-1 flex-wrap">
                  <span class="text-[10px] font-bold uppercase text-orange-400 bg-orange-500/10 px-2.5 py-0.5 rounded-md border border-orange-500/20">${catDisplayName}</span>
                  <span class="text-zinc-500 text-xs">• ${pkg.duration}</span>
                  <span class="text-[11px] text-amber-400 font-semibold hover:underline flex items-center gap-0.5">
                    Info <svg class="w-3 h-3 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"/></svg>
                  </span>
                </div>
                <h3 class="text-base sm:text-lg font-extrabold text-white">${pkg.title}</h3>
                <p class="text-zinc-400 text-xs mt-0.5 line-clamp-1">${pkg.description || ''}</p>
              </div>
              <div class="flex items-center justify-between sm:justify-end gap-2.5 w-full sm:w-auto border-t sm:border-t-0 border-white/10 pt-3 sm:pt-0">
                <button onclick="openCatalogViewer(${pkg.id})" class="${hasCatalog ? 'bg-white/10 hover:bg-white/20 text-orange-400 border border-orange-500/40' : 'bg-white/5 text-zinc-600 border border-white/5 cursor-not-allowed'} font-bold text-xs px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap">
                  📄 Katalog ${hasCatalog ? '' : '(Tiada)'}
                </button>
                <div class="text-right ml-1">
                  <span class="text-[10px] uppercase font-bold text-orange-400 block leading-none mb-0.5">Bermula</span>
                  <span class="text-xl font-black text-white whitespace-nowrap">RM ${basePrice.toFixed(2)}</span>
                </div>
                <button onclick="openBookingModalById(${pkg.id})" class="bg-orange-600 hover:bg-orange-500 text-white px-4 py-2 rounded-xl font-bold text-xs transition shadow-md shadow-orange-600/30 whitespace-nowrap">
                  Tempah
                </button>
              </div>
            </div>

            <div id="desc_panel_${pkg.id}" class="hidden pt-3 mt-3 border-t border-white/10 text-xs text-zinc-300 leading-relaxed bg-white/5 p-3 rounded-xl">
              <span class="text-orange-400 font-bold block mb-1">📋 Penerangan Penuh Servis:</span>
              ${pkg.description || 'Tiada penerangan tambahan disediakan.'}
            </div>
          `;
          listView.appendChild(row);
        });

      } else {
        listView.classList.add('hidden');
        gridView.classList.remove('hidden');

        const filtered = allPackagesData.filter(p => p.category === currentCategoryFilter);
        filtered.forEach(pkg => {
          const catDisplayName = getCategoryName(pkg.category);
          const hasCatalog = !!pkg.catalog_url;
          const basePrice = parseFloat(pkg.price) || 0;

          const card = document.createElement('div');
          card.className = "glass-card glass-card-hover rounded-2xl p-6 flex flex-col justify-between";
          card.innerHTML = `
            <div>
              <div class="flex justify-between items-start mb-4">
                <span class="text-xs font-semibold uppercase text-orange-500 bg-orange-500/10 px-3 py-1 rounded-full border border-orange-500/20">${catDisplayName}</span>
                <span class="text-zinc-400 text-xs">${pkg.duration}</span>
              </div>
              <h3 class="text-xl font-bold text-white mb-2">${pkg.title}</h3>
              <p class="text-zinc-400 text-sm mb-6">${pkg.description || ''}</p>
            </div>
            <div class="pt-4 border-t border-white/10 flex items-center justify-between gap-2">
              <button onclick="openCatalogViewer(${pkg.id})" class="${hasCatalog ? 'bg-white/10 hover:bg-white/20 text-orange-400 border border-orange-500/40' : 'bg-white/5 text-zinc-600 border border-white/5 cursor-not-allowed'} font-bold text-xs px-3 py-2 rounded-xl transition flex items-center gap-1">
                📄 Katalog
              </button>
              <div class="flex items-center gap-3">
                <div class="text-right">
                  <span class="text-[10px] uppercase font-bold text-orange-400 block leading-none mb-0.5">Bermula</span>
                  <span class="text-xl font-black text-white">RM ${basePrice.toFixed(2)}</span>
                </div>
                <button onclick="openBookingModalById(${pkg.id})" class="bg-orange-600 hover:bg-orange-500 text-white px-4 py-2.5 rounded-xl font-semibold text-sm transition">Tempah</button>
              </div>
            </div>
          `;
          gridView.appendChild(card);
        });
      }
    }

    function filterCategory(category, element) {
      currentCategoryFilter = category;
      const buttons = document.querySelectorAll('.category-btn');
      buttons.forEach(btn => {
        btn.className = "category-btn px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition bg-white/5 text-zinc-300 border border-white/10 hover:text-white hover:bg-white/10 whitespace-nowrap shrink-0 uppercase";
      });

      const semuaPakejBtn = document.getElementById('btnSemuaPakej');
      if (category === 'all') {
        if (semuaPakejBtn) {
          semuaPakejBtn.className = "category-btn px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black transition bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-lg shadow-orange-600/40 border border-orange-400/50 whitespace-nowrap shrink-0 uppercase tracking-wider";
        }
      } else {
        if (semuaPakejBtn) {
          semuaPakejBtn.className = "category-btn px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition bg-white/5 text-zinc-300 border border-white/10 hover:text-white hover:bg-white/10 whitespace-nowrap shrink-0 uppercase tracking-wider";
        }
        if (element) {
          element.className = "category-btn px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-black transition bg-gradient-to-r from-orange-600 to-amber-600 text-white shadow-lg shadow-orange-600/40 border border-orange-400/50 whitespace-nowrap shrink-0 uppercase";
        }
      }

      renderCatalogViews();
    }

    // =========================================================
    // 9. MODAL TEMPAHAN, SAIZ KENDERAAN & TROLI
    // =========================================================
    function openBookingModal(initialPkg) {
      const priceForSize = getPackagePriceForSize(initialPkg, selectedVehicleSize);
      cartPackages = [{ id: initialPkg.id, title: initialPkg.title, price: priceForSize, originalPkg: initialPkg }];
      
      populateExtraPackageDropdown();
      renderCartUI();

      document.getElementById('bookingModal').classList.remove('hidden');
      document.querySelector('input[name="payment_type"][value="full"]').checked = true;
      updatePaymentCalculation();
    }

    function onVehicleSizeChange() {
      const select = document.getElementById('vehicleSizeSelect');
      if (!select) return;
      selectedVehicleSize = select.value;

      cartPackages.forEach(item => {
        if (item.originalPkg) {
          item.price = getPackagePriceForSize(item.originalPkg, selectedVehicleSize);
        }
      });

      renderCartUI();
      updatePaymentCalculation();
    }

    function populateExtraPackageDropdown() {
      const select = document.getElementById('extraPackageSelect');
      if (!select) return;
      select.innerHTML = '<option value="">-- Pilih Pakej Tambahan --</option>';

      allPackagesData.forEach(p => {
        const pPrice = getPackagePriceForSize(p, selectedVehicleSize);
        const opt = document.createElement('option');
        opt.value = p.id;
        opt.innerText = `${p.title} (RM ${pPrice.toFixed(2)})`;
        select.appendChild(opt);
      });
    }

    function addExtraPackageToCart() {
      const select = document.getElementById('extraPackageSelect');
      if (!select.value) {
        alert('Sila pilih pakej tambahan dahulu!');
        return;
      }

      const pkgId = select.value;
      const pkg = allPackagesData.find(p => p.id == pkgId);
      if (!pkg) return;

      if (cartPackages.some(item => item.id == pkg.id)) {
        alert('Pakej ini sudah ada dalam senarai tempahan anda.');
        return;
      }

      const pPrice = getPackagePriceForSize(pkg, selectedVehicleSize);
      cartPackages.push({ id: pkg.id, title: pkg.title, price: pPrice, originalPkg: pkg });
      select.selectedIndex = 0;

      renderCartUI();
      updatePaymentCalculation();
    }

    function removeFromCart(index) {
      if (cartPackages.length <= 1) {
        alert('Tempahan sekurang-kurangnya mesti mempunyai 1 pakej!');
        return;
      }
      cartPackages.splice(index, 1);
      renderCartUI();
      updatePaymentCalculation();
    }

    function renderCartUI() {
      const container = document.getElementById('modalCartList');
      const headerLabel = document.getElementById('cartCountHeader');
      if (!container) return;
      
      container.innerHTML = '';
      if (headerLabel) {
        headerLabel.innerText = `Pakej Dipilih (${cartPackages.length}):`;
      }

      cartPackages.forEach((item, idx) => {
        const div = document.createElement('div');
        div.className = "flex items-center justify-between bg-gradient-to-r from-orange-500/10 to-amber-500/10 border border-orange-500/30 p-2.5 rounded-xl";
        div.innerHTML = `
          <span class="text-xs font-black text-orange-400 truncate mr-2">
            ${item.title} <span class="text-white font-bold ml-1">(RM ${item.price.toFixed(2)})</span>
          </span>
          ${cartPackages.length > 1 ? `
            <button type="button" onclick="removeFromCart(${idx})" class="text-zinc-400 hover:text-red-400 text-xs px-2 py-0.5 rounded font-bold transition shrink-0">✕ Padam</button>
          ` : ''}
        `;
        container.appendChild(div);
      });
    }

    function getTotalCartPrice() {
      return cartPackages.reduce((sum, item) => sum + item.price, 0);
    }

    function updatePaymentCalculation() {
      const totalPrice = getTotalCartPrice();
      const paymentType = document.querySelector('input[name="payment_type"]:checked').value;
      const dropdownContainer = document.getElementById('depositDropdownContainer');
      const notice = document.getElementById('studioBalanceNotice');
      const payableNowSpan = document.getElementById('modalPayableNow');

      if (paymentType === 'full') {
        dropdownContainer.classList.add('hidden');
        notice.classList.add('hidden');
        payableNowSpan.innerText = 'RM ' + totalPrice.toFixed(2);
      } else {
        dropdownContainer.classList.remove('hidden');
        notice.classList.remove('hidden');

        const depositVal = parseFloat(document.getElementById('depositAmountSelect').value) || 0;
        const studioBalance = Math.max(0, totalPrice - depositVal);

        payableNowSpan.innerText = 'RM ' + depositVal.toFixed(2);
        notice.innerText = `Baki bayar di studio: RM ${studioBalance.toFixed(2)}`;
      }
    }

    function closeBookingModal() { 
      document.getElementById('bookingModal').classList.add('hidden'); 
    }

    async function handleBookingSubmit(e) {
      e.preventDefault();
      if (!_supabase) {
        alert('Sila konfigurasikan Project URL dan API Key pangkalan data Supabase terlebih dahulu.');
        return;
      }

      const submitBtn = document.getElementById('btnSubmitBooking');
      const originalText = submitBtn ? submitBtn.innerText : "Sahkan & Bayar";
      if (submitBtn) {
        submitBtn.innerText = "Sila tunggu, memproses...";
        submitBtn.disabled = true;
      }

      const totalPrice = getTotalCartPrice();
      const combinedServiceNames = cartPackages.map(c => c.title).join(' + ') + ` [${selectedVehicleSize}]`;
      const paymentType = document.querySelector('input[name="payment_type"]:checked').value;
      
      let methodText = 'ToyyibPay (Bayaran Penuh FPX)';
      if (paymentType === 'deposit') {
        const depVal = parseFloat(document.getElementById('depositAmountSelect').value) || 0;
        const balVal = Math.max(0, totalPrice - depVal);
        methodText = `Deposit Tempatan (RM ${depVal.toFixed(2)}) - Baki Studio RM ${balVal.toFixed(2)}`;
      }

      const bookingObj = {
        service_name: combinedServiceNames,
        customer_name: document.getElementById('bookCustomerName').value,
        whatsapp: document.getElementById('bookWhatsapp').value,
        vehicle_model: document.getElementById('bookVehicleModel').value,
        plate_number: document.getElementById('bookPlateNumber').value,
        booking_date: document.getElementById('bookDate').value,
        slot_time: document.getElementById('bookSlotTime').value,
        payment_method: methodText,
        amount: totalPrice
      };

      const { error } = await _supabase.from('bookings').insert([bookingObj]);

      if (error) {
        alert('Gagal merekodkan tempahan: ' + error.message);
        if (submitBtn) {
          submitBtn.innerText = originalText;
          submitBtn.disabled = false;
        }
        return;
      }

      const isDeposit = paymentType === 'deposit';
      const finalAmount = isDeposit 
        ? parseFloat(document.getElementById('depositAmountSelect')?.value || 0)
        : bookingObj.amount;

      try {
        const res = await fetch('/.netlify/functions/create-bill', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            nama: bookingObj.customer_name,
            phone: bookingObj.whatsapp,
            email: document.getElementById('bookEmail')?.value || 'zeqidas.studio@gmail.com',
            model_kenderaan: bookingObj.vehicle_model,
            plat_no: bookingObj.plate_number,
            tarikh_slot: bookingObj.booking_date,
            masa_slot: bookingObj.slot_time,
            pakej: bookingObj.service_name,
            jumlah: finalAmount,
            kaedah_bayaran: isDeposit ? 'Deposit Tempatan' : 'ToyyibPay (Bayaran Penuh FPX)'
          })
        });

        const result = await res.json();
        if (result.paymentUrl) {
          window.location.href = result.paymentUrl;
        } else {
          alert('Tempahan anda berjaya direkodkan! Kami akan menghubungi anda melalui WhatsApp.');
          closeBookingModal();
          e.target.reset();
          if (isAdminLoggedIn) fetchBookingsFromSupabase(true);
        }
      } catch (err) {
        alert('Tempahan anda berjaya direkodkan! Kami akan menghubungi anda melalui WhatsApp.');
        closeBookingModal();
        e.target.reset();
        if (isAdminLoggedIn) fetchBookingsFromSupabase(true);
      } finally {
        if (submitBtn) {
          submitBtn.innerText = originalText;
          submitBtn.disabled = false;
        }
      }
    }

    // =========================================================
    // 10. MUAT TEMPAHAN & ACCORDION (MOD ADMIN)
    // =========================================================
    async function fetchBookingsFromSupabase(isManualRefresh = false) {
      if (!_supabase) return;
      const { data: bookings, error } = await safeSupabaseQuery(
        _supabase.from('bookings').select('*').order('id', { ascending: false })
      );

      if (!error && bookings) {
        allBookingsData = bookings;
      }

      populateMonthlyFilterDropdown();
      updateMonthlyAnalytics();

      if (isManualRefresh) {
        showAdminToast('🔄 Dikemaskini', 'Senarai tempahan telah dikemaskini dari Supabase.');
      }
    }

    function populateMonthlyFilterDropdown() {
      const select = document.getElementById('monthlyFilterSelect');
      if (!select) return;
      
      const currentSelected = select.value;
      select.innerHTML = '';

      const monthsMap = new Set();
      const now = new Date();
      const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      monthsMap.add(currentMonthKey);

      allBookingsData.forEach(b => {
        if (b.booking_date) {
          const parts = b.booking_date.split('-');
          if (parts.length >= 2) {
            monthsMap.add(`${parts[0]}-${parts[1]}`);
          }
        }
      });

      Array.from(monthsMap).sort().reverse().forEach(mKey => {
        const [year, month] = mKey.split('-');
        const dateObj = new Date(year, parseInt(month) - 1, 1);
        const monthName = dateObj.toLocaleString('ms-MY', { month: 'long', year: 'numeric' });
        
        const opt = document.createElement('option');
        opt.value = mKey;
        opt.innerText = monthName;
        if (currentSelected && currentSelected === mKey) {
          opt.selected = true;
        }
        select.appendChild(opt);
      });
    }

    function updateMonthlyAnalytics() {
      const select = document.getElementById('monthlyFilterSelect');
      if (!select || !select.value) return;
      const selectedMonthKey = select.value;

      const [selYear, selMonth] = selectedMonthKey.split('-');

      const filtered = allBookingsData.filter(b => {
        if (!b.booking_date) return false;
        const parts = b.booking_date.split('-');
        if (parts.length < 2) return false;
        return parts[0] === selYear && parts[1] === selMonth;
      });

      let totalSales = 0;
      const categoryCounts = {};

      filtered.forEach(b => {
        totalSales += parseFloat(b.amount || 0);
        const matchedPkg = allPackagesData.find(p => b.service_name.includes(p.title));
        const catId = matchedPkg ? matchedPkg.category : 'Lain-lain';
        const catName = getCategoryName(catId);
        categoryCounts[catName] = (categoryCounts[catName] || 0) + 1;
      });

      const salesEl = document.getElementById('monthlySalesVal');
      const countEl = document.getElementById('monthlyBookingsCount');
      if (salesEl) salesEl.innerText = `RM ${totalSales.toFixed(2)}`;
      if (countEl) countEl.innerText = `${filtered.length} Slot`;

      renderCategoryPieChart(categoryCounts);
      renderAdminBookingsAccordionList(filtered);
    }

    function renderCategoryPieChart(categoryCounts) {
      const canvasEl = document.getElementById('categoryPieChart');
      if (!canvasEl) return;
      const ctx = canvasEl.getContext('2d');
      
      const labels = Object.keys(categoryCounts);
      const dataValues = Object.values(categoryCounts);

      if (pieChartInstance) {
        pieChartInstance.destroy();
      }

      if (labels.length === 0) {
        pieChartInstance = new Chart(ctx, {
          type: 'pie',
          data: {
            labels: ['Tiada Data'],
            datasets: [{ data: [1], backgroundColor: ['#27272a'] }]
          },
          options: { responsive: true, maintainAspectRatio: false }
        });
        return;
      }

      pieChartInstance = new Chart(ctx, {
        type: 'pie',
        data: {
          labels: labels,
          datasets: [{
            data: dataValues,
            backgroundColor: ['#ea580c', '#f59e0b', '#eab308', '#10b981', '#3b82f6', '#a855f7'],
            borderWidth: 2,
            borderColor: '#16161D'
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: '#a1a1aa', font: { family: 'Plus Jakarta Sans', size: 11 } }
            }
          }
        }
      });
    }

    function renderAdminBookingsAccordionList(filteredData) {
      const container = document.getElementById('adminBookingsAccordionList');
      if (!container) return;
      container.innerHTML = '';

      const dataToRender = filteredData || allBookingsData;

      if (dataToRender.length === 0) {
        container.innerHTML = `
          <div class="glass-card rounded-xl p-8 text-center text-zinc-500 text-xs">
            <span class="text-2xl block mb-2">📭</span>
            Tiada tempahan direkodkan bagi bulan yang dipilih.
          </div>
        `;
        return;
      }

      dataToRender.forEach((b, index) => {
        const cleanPhone = b.whatsapp ? b.whatsapp.replace(/[^0-9]/g, '') : '';
        const card = document.createElement('div');
        card.className = "bg-white/5 border border-white/10 rounded-xl overflow-hidden transition hover:border-orange-500/40";
        card.innerHTML = `
          <div onclick="toggleBookingAccordion(${b.id})" class="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none bg-[#16161D]/60 hover:bg-white/5 transition">
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-lg bg-orange-600/20 border border-orange-500/30 flex items-center justify-center font-bold text-orange-400 text-xs shrink-0">
                #${index + 1}
              </div>
              <div>
                <div class="flex items-center gap-2 flex-wrap">
                  <h4 class="font-extrabold text-white text-sm sm:text-base">${b.customer_name}</h4>
                  <span class="text-[11px] font-bold text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded border border-orange-500/20">${b.plate_number || 'TIADA PLAT'}</span>
                  <span class="text-[10px] text-zinc-400">(${b.vehicle_model || '-'})</span>
                </div>
                <p class="text-xs text-zinc-400 mt-0.5 flex items-center gap-2">
                  <span>📅 ${b.booking_date}</span>
                  <span>⏰ ${b.slot_time}</span>
                  <span class="text-white font-bold">• RM ${parseFloat(b.amount).toFixed(2)}</span>
                </p>
              </div>
            </div>

            <div class="flex items-center gap-2 self-end sm:self-center shrink-0">
              <button onclick="event.stopPropagation(); copyBookingInfo(${b.id})" class="bg-gradient-to-r from-orange-600 to-amber-600 hover:from-orange-500 hover:to-amber-500 text-white font-extrabold text-xs px-3 py-1.5 rounded-lg transition shadow flex items-center gap-1 active:scale-95">
                📋 Salin Info (WA/TG)
              </button>
              <a href="https://wa.me/${cleanPhone}" target="_blank" onclick="event.stopPropagation();" class="bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 text-xs font-bold px-3 py-1.5 rounded-lg transition flex items-center gap-1">
                💬 WhatsApp
              </a>
              <span id="accordion_arrow_${b.id}" class="text-zinc-400 text-xs transform transition duration-200">
                ▼
              </span>
            </div>
          </div>

          <div id="booking_detail_${b.id}" class="hidden p-4 bg-[#0F0F14]/90 border-t border-white/10 text-xs text-zinc-300 space-y-3">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div class="bg-white/5 p-3 rounded-xl border border-white/5 space-y-1.5">
                <span class="text-[10px] text-orange-400 font-extrabold uppercase tracking-wider block">📦 Butiran Servis & Pakej:</span>
                <p class="text-white font-bold text-sm">${b.service_name}</p>
                <p class="text-zinc-400"><b class="text-zinc-300">Nilai Servis:</b> RM ${parseFloat(b.amount).toFixed(2)}</p>
                <p class="text-zinc-400"><b class="text-zinc-300">Status/Kaedah Bayaran:</b> <span class="text-amber-400 font-bold">${b.payment_method || 'ToyyibPay FPX'}</span></p>
              </div>

              <div class="bg-white/5 p-3 rounded-xl border border-white/5 space-y-1.5">
                <span class="text-[10px] text-orange-400 font-extrabold uppercase tracking-wider block">👤 Butiran Pelanggan:</span>
                <p><b class="text-zinc-400">Nama Penuh:</b> <span class="text-white font-semibold">${b.customer_name}</span></p>
                <p><b class="text-zinc-400">No. WhatsApp:</b> <a href="https://wa.me/${cleanPhone}" target="_blank" class="text-emerald-400 underline font-semibold">${b.whatsapp}</a></p>
                <p><b class="text-zinc-400">Kenderaan:</b> ${b.vehicle_model} (<span class="text-orange-400 font-bold">${b.plate_number}</span>)</p>
                <p><b class="text-zinc-400">Tarikh & Masa Slot:</b> <span class="text-white font-bold">${b.booking_date} @ ${b.slot_time}</span></p>
              </div>
            </div>

            <div class="pt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/5">
              <span class="text-[11px] text-zinc-500 italic">ID Rekod Supabase: #${b.id}</span>
              <button onclick="copyBookingInfo(${b.id})" class="bg-white/10 hover:bg-orange-600 text-white font-bold text-xs px-4 py-2 rounded-xl transition flex items-center gap-1.5 shadow">
                📋 Salin Teks Format WhatsApp/Telegram Staf
              </button>
            </div>
          </div>
        `;
        container.appendChild(card);
      });
    }

    function toggleBookingAccordion(bookingId) {
      const panel = document.getElementById(`booking_detail_${bookingId}`);
      const arrow = document.getElementById(`accordion_arrow_${bookingId}`);
      if (!panel) return;

      const isHidden = panel.classList.contains('hidden');
      if (isHidden) {
        panel.classList.remove('hidden');
        if (arrow) arrow.style.transform = 'rotate(180deg)';
      } else {
        panel.classList.add('hidden');
        if (arrow) arrow.style.transform = 'rotate(0deg)';
      }
    }

    // =========================================================
    // 11. SALIN INFO TEMPAHAN KE WHATSAPP / TELEGRAM
    // =========================================================
    function copyBookingInfo(bookingId) {
      const booking = allBookingsData.find(b => b.id == bookingId);
      if (!booking) return;

      const cleanPhone = booking.whatsapp ? booking.whatsapp.replace(/[^0-9]/g, '') : '';
      const formattedText = 
`🚗 *TEMPAHAN BARU ZEQIDAS DETAIL* 🚗
━━━━━━━━━━━━━━━━━━━━
👤 *Pelanggan:* ${booking.customer_name}
📱 *WhatsApp:* https://wa.me/${cleanPhone} (${booking.whatsapp})
🚘 *Model Kenderaan:* ${booking.vehicle_model}
🔢 *No Plat:* ${booking.plate_number}
📅 *Tarikh Slot:* ${booking.booking_date}
⏰ *Masa:* ${booking.slot_time}
📦 *Pakej Dipilih:* ${booking.service_name}
💰 *Jumlah Nilai:* RM ${parseFloat(booking.amount).toFixed(2)}
💳 *Kaedah Bayaran:* ${booking.payment_method || 'ToyyibPay FPX'}
━━━━━━━━━━━━━━━━━━━━
📌 _Mohon staf bertugas ambil maklum dan buat persediaan slot kenderaan ini._`;

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(formattedText).then(() => {
          showAdminToast('📋 Berjaya Disalin!', `Maklumat tempahan ${booking.customer_name} sedia untuk di-forward ke WhatsApp / Telegram staf.`);
        }).catch(() => fallbackCopyText(formattedText));
      } else {
        fallbackCopyText(formattedText);
      }
    }

    function fallbackCopyText(text) {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      try {
        document.execCommand('copy');
        showAdminToast('📋 Berjaya Disalin!', 'Maklumat tempahan sedia untuk di-forward ke WhatsApp / Telegram staf.');
      } catch (err) {
        alert('Gagal menyalin maklumat secara automatik. Sila salin manual.');
      }
      document.body.removeChild(textArea);
    }

    // =========================================================
    // 12. ULASAN PELANGGAN & BALAS / PADAM ULASAN
    // =========================================================
    async function fetchReviewsFromSupabase() {
      if (!_supabase) return;
      const { data: reviews, error } = await safeSupabaseQuery(
        _supabase.from('reviews').select('*')
      );

      if (!error && reviews) {
        allReviewsData = reviews;
      }
      renderReviewsUI();
      renderAdminReviewsManager();
    }

    function openReplyReviewModal(reviewId) {
      const rev = allReviewsData.find(r => r.id == reviewId);
      if (!rev) return;

      document.getElementById('replyReviewId').value = rev.id;
      document.getElementById('replyModalCustomerInfo').innerText = `${rev.name} (${rev.vehicle})`;
      document.getElementById('replyModalCustomerComment').innerText = `"${rev.comment}"`;
      document.getElementById('replyText').value = rev.reply || '';

      document.getElementById('replyReviewModal').classList.remove('hidden');
    }

    function closeReplyReviewModal() {
      document.getElementById('replyReviewModal').classList.add('hidden');
    }

    async function handleSaveReviewReply(e) {
      e.preventDefault();
      if (!_supabase) return;

      const reviewId = document.getElementById('replyReviewId').value;
      const replyContent = document.getElementById('replyText').value.trim();

      const { error } = await _supabase.from('reviews').update({ reply: replyContent }).eq('id', reviewId);

      if (error) {
        alert('Gagal menyimpan balasan ulasan: ' + error.message);
      } else {
        alert('Balasan ulasan berjaya disimpan!');
        closeReplyReviewModal();
        fetchReviewsFromSupabase();
      }
    }

    async function deleteReviewFromSupabase(reviewId) {
      if (!_supabase) return;
      if (confirm('Adakah anda pasti mahu memadam ulasan ini?')) {
        const { error } = await _supabase.from('reviews').delete().eq('id', reviewId);
        if (error) {
          alert('Gagal memadam ulasan: ' + error.message);
        } else {
          alert('Ulasan berjaya dipadam!');
          fetchReviewsFromSupabase();
        }
      }
    }

    function renderAdminReviewsManager() {
      const container = document.getElementById('adminReviewsList');
      if (!container) return;
      container.innerHTML = '';

      if (allReviewsData.length === 0) {
        container.innerHTML = `<p class="text-zinc-500 text-xs py-2">Belum ada ulasan daripada pelanggan.</p>`;
        return;
      }

      allReviewsData.forEach(rev => {
        const stars = '★'.repeat(rev.rating) + '☆'.repeat(5 - rev.rating);
        const div = document.createElement('div');
        div.className = "bg-white/5 border border-white/10 p-3.5 rounded-xl flex flex-col gap-2.5";
        div.innerHTML = `
          <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <div>
              <div class="flex items-center gap-2 mb-1">
                <span class="font-bold text-white text-xs">${rev.name}</span>
                <span class="text-[11px] text-zinc-400">(${rev.vehicle})</span>
                <span class="text-amber-400 text-xs font-bold tracking-wider">${stars}</span>
              </div>
              <p class="text-xs text-zinc-300">"${rev.comment}"</p>
            </div>
            <div class="flex items-center gap-2 self-end sm:self-auto shrink-0">
              <button onclick="openReplyReviewModal(${rev.id})" class="bg-orange-600/80 hover:bg-orange-500 text-white text-xs font-bold px-3 py-1.5 rounded-lg shadow transition">
                💬 ${rev.reply ? 'Edit Balasan' : 'Balas Ulasan'}
              </button>
              <button onclick="deleteReviewFromSupabase(${rev.id})" class="bg-red-500/20 hover:bg-red-500/30 text-red-400 border border-red-500/30 text-xs font-bold px-3 py-1.5 rounded-lg transition">
                🗑️ Padam
              </button>
            </div>
          </div>

          ${rev.reply ? `
            <div class="bg-orange-500/10 border-l-2 border-orange-500 p-2.5 rounded-r-lg text-xs mt-1">
              <span class="font-bold text-orange-400 block mb-0.5">Balasan Admin:</span>
              <p class="text-zinc-300">${rev.reply}</p>
            </div>
          ` : ''}
        `;
        container.appendChild(div);
      });
    }

    function changeReviewSort(order) {
      reviewSortOrder = order;
      reviewCurrentPage = 1;
      renderReviewsUI();
    }

    function changeReviewPage(direction) {
      reviewCurrentPage += direction;
      renderReviewsUI();
    }

    function renderReviewsUI() {
      const reviewsList = document.getElementById('reviewsList');
      const paginationControls = document.getElementById('reviewPaginationControls');
      if (!reviewsList) return;
      reviewsList.innerHTML = '';

      if (allReviewsData.length === 0) {
        reviewsList.innerHTML = `<p class="text-zinc-500 text-xs col-span-2 text-center py-4">Belum ada ulasan. Jadilah yang pertama memberikan ulasan!</p>`;
        if (paginationControls) paginationControls.classList.add('hidden');
        return;
      }

      let sortedReviews = [...allReviewsData];
      if (reviewSortOrder === 'latest') {
        sortedReviews.sort((a, b) => b.id - a.id);
      } else {
        sortedReviews.sort((a, b) => a.id - b.id);
      }

      const totalRating = allReviewsData.reduce((sum, r) => sum + r.rating, 0);
      const avg = (totalRating / allReviewsData.length).toFixed(1);
      const kpiRatingEl = document.getElementById('kpiRating');
      if (kpiRatingEl) kpiRatingEl.innerText = `★ ${avg} / 5.0`;

      const totalPages = Math.ceil(sortedReviews.length / reviewsPerPage);
      reviewCurrentPage = Math.max(1, Math.min(reviewCurrentPage, totalPages));

      const startIndex = (reviewCurrentPage - 1) * reviewsPerPage;
      const paginatedReviews = sortedReviews.slice(startIndex, startIndex + reviewsPerPage);

      paginatedReviews.forEach(rev => {
        const stars = '★'.repeat(rev.rating) + '☆'.repeat(5 - rev.rating);
        const reviewCard = document.createElement('div');
        reviewCard.className = "glass-card rounded-2xl p-5 sm:p-6";
        reviewCard.innerHTML = `
          <div class="flex justify-between items-start mb-3">
            <div>
              <h4 class="font-bold text-white text-sm">${rev.name}</h4>
              <span class="text-[11px] text-zinc-500">${rev.vehicle}</span>
            </div>
            <div class="text-amber-400 text-sm tracking-widest">${stars}</div>
          </div>
          <p class="text-zinc-300 text-sm mb-4">"${rev.comment}"</p>
          ${rev.reply ? `
            <div class="bg-white/5 border-l-2 border-orange-500 p-3 rounded-r-xl text-xs">
              <span class="font-bold text-orange-400 block mb-1">Balasan Zeqidas Detail:</span>
              <p class="text-zinc-400">${rev.reply}</p>
            </div>
          ` : ''}
        `;
        reviewsList.appendChild(reviewCard);
      });

      if (allReviewsData.length > reviewsPerPage && paginationControls) {
        paginationControls.classList.remove('hidden');
        document.getElementById('reviewPageIndicator').innerText = `Halaman ${reviewCurrentPage} daripada ${totalPages}`;
        document.getElementById('btnPrevReview').disabled = (reviewCurrentPage === 1);
        document.getElementById('btnNextReview').disabled = (reviewCurrentPage === totalPages);
      } else if (paginationControls) {
        paginationControls.classList.add('hidden');
      }
    }

    async function handleAddReview(e) {
      e.preventDefault();
      if (!_supabase) { alert('Sila masukkan Project URL dan API Key dahulu!'); return; }

      const newRev = {
        name: document.getElementById('revName').value,
        vehicle: document.getElementById('revVehicle').value,
        rating: parseInt(document.getElementById('revRating').value),
        comment: document.getElementById('revComment').value
      };

      const { error } = await _supabase.from('reviews').insert([newRev]);

      if (error) {
        alert('Gagal menghantar ulasan: ' + error.message);
      } else {
        alert('Terima kasih! Ulasan anda berjaya dihantar.');
        closeAddReviewModal();
        e.target.reset();
        fetchReviewsFromSupabase();
      }
    }

    // =========================================================
    // 13. TAMBAH PAKEJ BAHARU
    // =========================================================
    async function handleAddPackage(e) {
      e.preventDefault();
      if (!_supabase) { alert('Sila masukkan Project URL dan API Key dahulu!'); return; }

      const urlInput = document.getElementById('pkgCatalogUrlInput').value.trim();
      const fileInput = document.getElementById('pkgCatalogFile');
      let catalogDataUrl = null;

      if (urlInput) {
        catalogDataUrl = urlInput;
      } else if (fileInput && fileInput.files && fileInput.files.length > 0) {
        catalogDataUrl = await processCatalogFile(fileInput);
      }

      const sizePricesObj = {};
      VEHICLE_SIZES.forEach(sz => {
        const safeKey = sz.replace(/[^a-zA-Z0-9]/g, '_');
        const val = document.getElementById(`addSize_${safeKey}`).value;
        if (val !== '' && val !== null && !isNaN(val)) {
          sizePricesObj[sz] = parseFloat(val);
        }
      });

      const nextOrder = allPackagesData.length + 1;

      const newPkg = {
        title: document.getElementById('pkgTitle').value,
        category: document.getElementById('pkgCategorySelect').value,
        price: parseFloat(document.getElementById('pkgPrice').value),
        duration: document.getElementById('pkgDuration').value,
        description: document.getElementById('pkgDesc').value,
        catalog_url: catalogDataUrl,
        size_prices: sizePricesObj,
        sort_order: nextOrder
      };

      const { error } = await _supabase.from('packages').insert([newPkg]);

      if (error) {
        alert('Gagal menambah pakej: ' + error.message);
      } else {
        alert('Pakej baharu berjaya diterbitkan ke dalam katalog!');
        closeAddPackageModal();
        e.target.reset();
        fetchPackagesFromSupabase();
      }
    }

    // =========================================================
    // 14. KAWALAN MODAL LAIN
    // =========================================================
    function openAddPackageModal() { document.getElementById('addPackageModal').classList.remove('hidden'); }
    function closeAddPackageModal() { document.getElementById('addPackageModal').classList.add('hidden'); }

    function openAddReviewModal() { document.getElementById('addReviewModal').classList.remove('hidden'); }
    function closeAddReviewModal() { document.getElementById('addReviewModal').classList.add('hidden'); }
  </script>
</body>
</html>
