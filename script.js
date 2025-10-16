/* script.js مصحح وكامل لـ CME Gold Edition
   - يفترض أن index.html يحتوي عناصر ذات المعرفات: 
     fromCurrency, toCurrency, amountInput, convertBtn, toggleTheme, loader,
     result, timestamp, trend, history, priceChart (canvas)
   - و Chart.js محمّل عبر CDN في HTML
*/

/* ==========================
   1) بيانات العملات مع الأعلام
   ========================== */
const currencies = {
  "EGP":"🇪🇬 الجنيه المصري",
  "SAR":"🇸🇦 الريال السعودي",
  "AED":"🇦🇪 الدرهم الإماراتي",
  "QAR":"🇶🇦 الريال القطري",
  "KWD":"🇰🇼 الدينار الكويتي",
  "BHD":"🇧🇭 الدينار البحريني",
  "OMR":"🇴🇲 الريال العماني",
  "JOD":"🇯🇴 الدينار الأردني",
  "IQD":"🇮🇶 الدينار العراقي",
  "LBP":"🇱🇧 الليرة اللبنانية",
  "SYP":"🇸🇾 الليرة السورية",
  "YER":"🇾🇪 الريال اليمني",
  "SDG":"🇸🇩 الجنيه السوداني",
  "DZD":"🇩🇿 الدينار الجزائري",
  "LYD":"🇱🇾 الدينار الليبي",
  "TND":"🇹🇳 الدينار التونسي",
  "MAD":"🇲🇦 الدرهم المغربي",
  "ILS":"🇮🇱 الشيكل الإسرائيلي",
  "TRY":"🇹🇷 الليرة التركية",
  "USD":"🇺🇸 الدولار الأمريكي",
  "EUR":"🇪🇺 اليورو",
  "GBP":"🇬🇧 الجنيه الإسترليني",
  "CHF":"🇨🇭 الفرنك السويسري",
  "CAD":"🇨🇦 الدولار الكندي",
  "AUD":"🇦🇺 الدولار الأسترالي",
  "JPY":"🇯🇵 الين الياباني",
  "CNY":"🇨🇳 اليوان الصيني"
};

/* ==========================
   2) عناصر DOM الأساسية
   ========================== */
const fromSelect = document.getElementById("fromCurrency");
const toSelect = document.getElementById("toCurrency");
const amountInput = document.getElementById("amountInput");
const convertBtn = document.getElementById("convertBtn");
const toggleThemeBtn = document.getElementById("toggleTheme");
const loader = document.getElementById("loader");

const resultDiv = document.getElementById("result");
const timestampDiv = document.getElementById("timestamp");
const trendDiv = document.getElementById("trend");
const historyList = document.getElementById("history");

/* تحقّق أن العناصر موجودة */
if (!fromSelect || !toSelect || !amountInput || !convertBtn || !resultDiv || !historyList || !document.getElementById("priceChart")) {
  console.error("عنصر مفقود في الصفحة. تأكد من أن HTML يحتوي على العناصر المطلوبة.");
}

/* ==========================
   3) تعبئة قوائم العملات بالعلم والاسم
   ========================== */
function populateCurrencySelects() {
  // افرغ القوائم أولاً (في حال إعادة التشغيل)
  fromSelect.innerHTML = "";
  toSelect.innerHTML = "";

  for (const code in currencies) {
    const txt = `${currencies[code]} — ${code}`;
    const opt1 = document.createElement("option");
    opt1.value = code;
    opt1.textContent = txt;
    fromSelect.appendChild(opt1);

    const opt2 = document.createElement("option");
    opt2.value = code;
    opt2.textContent = txt;
    toSelect.appendChild(opt2);
  }

  // قيم افتراضية
  if (fromSelect.querySelector('option[value="USD"]')) fromSelect.value = "USD";
  if (toSelect.querySelector('option[value="EGP"]')) toSelect.value = "EGP";
}
populateCurrencySelects();

/* ==========================
   4) شاشة التحميل (splash) تختفي بعد التحميل
   ========================== */
window.addEventListener("load", () => {
  // إخفاء تدريجي بعد 1.2 ثانية
  setTimeout(() => {
    if (loader) {
      loader.style.opacity = "0";
      loader.style.pointerEvents = "none";
      setTimeout(() => loader.style.display = "none", 700);
    }
  }, 1200);
});

/* ==========================
   5) Theme toggle (وضع داكن متاح أصلاً)
   ========================== */
toggleThemeBtn?.addEventListener("click", () => {
  document.body.classList.toggle("dark-mode");
});

/* ==========================
   6) Sound effect عند النجاح (خيار آمن)
   ========================== */
function playSuccessSound() {
  try {
    const audio = new Audio("https://cdn.pixabay.com/download/audio/2022/03/15/audio_4b2e0d0b55.mp3?filename=button-124476.mp3");
    audio.volume = 0.35;
    audio.play().catch(()=>{/* تجاهل خطأ التشغيل في بعض المتصفحات */});
  } catch (e) {
    // تجاهل
  }
}

/* ==========================
   7) History في localStorage
   ========================== */
function saveHistory(entry) {
  const old = JSON.parse(localStorage.getItem("cme_history") || "[]");
  old.unshift(entry);
  const limited = old.slice(0, 6);
  localStorage.setItem("cme_history", JSON.stringify(limited));
  renderHistory();
}

function renderHistory() {
  const items = JSON.parse(localStorage.getItem("cme_history") || "[]");
  if (!items || items.length === 0) {
    historyList.innerHTML = "<li>لا توجد تحويلات حتى الآن</li>";
    return;
  }
  historyList.innerHTML = items.map(i => `<li>${i}</li>`).join("");
}
renderHistory();

/* ==========================
   8) Chart.js إعداد المخطط (مُهيأ بمقاسات افتراضية)
   ========================== */
const chartCanvas = document.getElementById("priceChart");
let chartInstance = null;

function createChart() {
  if (!chartCanvas) return;
  const ctx = chartCanvas.getContext("2d");
  chartInstance = new Chart(ctx, {
    type: "line",
    data: {
      labels: ["قبل 6 أيام","قبل 5 أيام","قبل 4 أيام","قبل 3 أيام","قبل يومين","أمس","الآن"],
      datasets: [{
        label: "سعر (مُحاكاة)",
        data: [1,1.01,1.005,1.008,1.012,1.006,1.009],
        borderColor: "#ffcc33",
        backgroundColor: "rgba(255,204,51,0.12)",
        tension: 0.35,
        fill: true,
        pointRadius: 4,
        pointHoverRadius: 6
      }]
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: "#ddd" }, grid: { color: "rgba(255,255,255,0.03)" } },
        y: { ticks: { color: "#ddd" }, grid: { color: "rgba(255,255,255,0.03)" } }
      }
    }
  });
}
createChart();

/* تحديث المخطط ببيانات حول السعر الحالي (محاكاة بسيطة) */
function updateChartWithRate(rate) {
  if (!chartInstance) return;
  const base = Number(rate) || 1;
  const arr = [];
  // نولّد 7 نقاط مقاربة للسعر الحالي مع بعض التباين الطبيعي
  for (let i=6;i>=0;i--) {
    const variance = Math.sin(i*0.6) * 0.007 + (Math.random()*0.01 - 0.005);
    arr.push(+(base * (1 + variance)).toFixed(4));
  }
  chartInstance.data.datasets[0].data = arr;
  chartInstance.update();
}

/* ==========================
   9) جلب السعر من API وتحويل العملة
   ========================== */
async function fetchRate(base) {
  // استخدام open.er-api.com كما ناقشنا (بدون مفتاح عادة)
  const url = `https://open.er-api.com/v6/latest/${base}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Network response not ok");
  const json = await res.json();
  return json;
}

async function convertCurrency() {
  const from = fromSelect.value;
  const to = toSelect.value;
  const amount = parseFloat(amountInput.value);

  if (!from || !to) {
    resultDiv.textContent = "⚠️ اختر عملتين صحيحتين.";
    return;
  }
  if (isNaN(amount) || amount <= 0) {
    resultDiv.textContent = "⚠️ أدخل مبلغًا صالحًا أكبر من صفر.";
    return;
  }

  // حالة تحميل
  resultDiv.textContent = "🔄 جاري التحويل...";
  timestampDiv.textContent = "";
  trendDiv.textContent = "";

  try {
    const data = await fetchRate(from);
    if (!data || !data.rates || typeof data.rates[to] === "undefined") {
      resultDiv.textContent = "❌ العملة غير مدعومة أو البيانات غير متاحة.";
      return;
    }

    const rate = Number(data.rates[to]);
    const converted = (amount * rate).toFixed(2);

    // عرض النتيجة
    resultDiv.innerHTML = `✅ <strong>${amount} ${from}</strong> = <span style="background:linear-gradient(90deg,#ffe07a,#ffb000);-webkit-background-clip:text;color:transparent;font-weight:800">${converted} ${to}</span>`;

    // طباعة التاريخ إن وجد
    timestampDiv.textContent = `آخر تحديث: ${data.time_last_update_utc || data.date || "-"}`;

    // محاكاة مقارنة بالأمس لعرض اتجاه (trend)
    const yesterday = rate * (1 + (Math.random() * 0.02 - 0.01));
    const diff = rate - yesterday;
    const pct = ((diff / yesterday) * 100).toFixed(2);
    trendDiv.textContent = diff >= 0 ? `⬆️ ارتفع ${Math.abs(pct)}% عن الأمس` : `⬇️ انخفض ${Math.abs(pct)}% عن الأمس`;

    // شغّل صوت وحدث السجل والمخطط
    playSuccessSound();
    saveHistory(`${new Date().toLocaleString()} — ${amount} ${from} → ${converted} ${to}`);
    updateChartWithRate(rate);

  } catch (err) {
    console.error(err);
    resultDiv.textContent = "⚠️ حدث خطأ أثناء الاتصال بالخادم.";
  }
}

/* ==========================
   10) ربط الأحداث
   ========================== */
convertBtn.addEventListener("click", convertCurrency);

// تحويل بالضغط على Enter داخل حقل المبلغ
amountInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") convertCurrency();
});

/* زر تحديث المخطط (إذا أردت إضافته لاحقًا) */
// لديك خيار لاستدعاء updateChartWithRate مع قيمة معينة عند الحاجة

/* ==========================
   11) تحسينات بسيطة: نسخ CSS gold class
   ========================== */
(function injectGoldClass(){
  const s = document.createElement("style");
  s.textContent = `.cme-gold{background:linear-gradient(90deg,#ffe07a,#ffb000); -webkit-background-clip:text; color:transparent; font-weight:800;}`;
  document.head.appendChild(s);
})();

/* نهاية الملف */