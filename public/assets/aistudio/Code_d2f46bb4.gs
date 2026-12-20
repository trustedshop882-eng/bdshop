/**
 * Trusted Shop — Google Apps Script (Web App)
 * কাজ: ১) প্রতিটি অর্ডার Google Sheet-এ স্থায়ীভাবে জমা  ২) অ্যাডমিনের WhatsApp-এ অটো মেসেজ (CallMeBot)
 *
 * সেটআপ (একবারই):
 * 1. Google Sheet খুলুন → Extensions → Apps Script → এই কোড পেস্ট করে Save করুন।
 *    (Sheet-এর ভেতর থেকে খুললে SHEET_ID খালি রাখলেই চলবে)
 * 2. নিচের CONFIG-এ WhatsApp নম্বর ও CallMeBot API Key বসান।
 *    API Key পেতে: callmebot.com-এর "Free API WhatsApp" পেজের নির্দেশনা অনুসরণ করুন।
 * 3. ওপরের ফাংশন-তালিকা থেকে testSetup বেছে Run করুন → অনুমতি (Authorize) দিন।
 *    Sheet-এ টেস্ট রো ও WhatsApp-এ টেস্ট মেসেজ আসবে।
 * 4. Deploy → New deployment → Type: Web app → Execute as: Me → Who has access: Anyone
 *    → Deploy → যে /exec লিংক পাবেন সেটি ওয়েবসাইটের অ্যাডমিন সেটিংসে বসান।
 * কোড বদলালে: Deploy → Manage deployments → Edit → New version → Deploy।
 */
const CONFIG = {
  SHEET_ID: '',                    // খালি = এই স্ক্রিপ্ট যে Sheet-এর সাথে যুক্ত সেটি
  SHEET_NAME: 'Orders',
  ADMIN_WHATSAPP: '8801854999250', // দেশের কোডসহ, + ছাড়া
  CALLMEBOT_APIKEY: '',            // এখানে আপনার API Key বসান (খালি থাকলে WhatsApp যাবে না, Sheet সেভ হবে)
  EMAIL_TO: ''                     // ঐচ্ছিক: ইমেইল নোটিফিকেশন চাইলে ইমেইল ঠিকানা দিন
};

const HEADERS = [
  'তারিখ', 'অর্ডার আইডি', 'কাস্টমারের নাম', 'মোবাইল', 'ঠিকানা', 'প্রোডাক্টের তালিকা',
  'পেমেন্ট মেথড', 'প্রেরকের নম্বর', 'TrxID', 'ডেলিভারি', 'উপমোট', 'ডিসকাউন্ট', 'ডেলিভারি চার্জ', 'মোট বিল'
];

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const data = JSON.parse(e.postData.contents);
    if (!data || !data.orderId || !data.customerName) throw new Error('Invalid order data');

    lock.waitLock(20000);
    const isNew = saveOrder_(data);
    lock.releaseLock();

    if (isNew) {
      sendWhatsApp_(data);
      sendEmail_(data);
    }
    return json_({ ok: true, duplicate: !isNew });
  } catch (err) {
    try { lock.releaseLock(); } catch (x) {}
    return json_({ ok: false, error: String(err) });
  }
}

function doGet() {
  return ContentService.createTextOutput('Trusted Shop order endpoint is running ✔');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function getSheet_() {
  const ss = CONFIG.SHEET_ID ? SpreadsheetApp.openById(CONFIG.SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sh) sh = ss.insertSheet(CONFIG.SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#e2e8f0');
    sh.setFrozenRows(1);
  }
  return sh;
}

function saveOrder_(o) {
  const sh = getSheet_();
  // একই অর্ডার দুইবার এলে ডুপ্লিকেট এড়ানো
  if (sh.getLastRow() > 1) {
    const ids = sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues().flat();
    if (ids.indexOf(o.orderId) !== -1) return false;
  }
  const items = (o.items || []).map(function (i) {
    return i.title + ' × ' + i.qty + ' (৳' + (Number(i.price) * Number(i.qty)) + ')';
  }).join(' | ');
  const payment = o.paymentMethod === 'COD' ? 'ক্যাশ অন ডেলিভারি' : o.paymentMethod;

  const row = [
    o.date || '', o.orderId, o.customerName, "'" + o.phone, o.address, items,
    payment, o.senderNumber || '-', o.trxId || '-', o.deliveryLabel || o.deliveryMethod || '',
    o.subtotal, o.discount, o.deliveryCharge, o.total
  ];
  sh.appendRow(row);
  return true;
}

function buildMessage_(o) {
  const items = (o.items || []).map(function (i) { return '• ' + i.title + ' × ' + i.qty; }).join('\n');
  return '🛒 নতুন অর্ডার!\n' +
    'আইডি: ' + o.orderId + '\n' +
    'নাম: ' + o.customerName + '\n' +
    'মোবাইল: ' + o.phone + '\n' +
    'ঠিকানা: ' + o.address + '\n' +
    items + '\n' +
    'পেমেন্ট: ' + (o.paymentMethod === 'COD' ? 'ক্যাশ অন ডেলিভারি' : o.paymentMethod + ' (Trx: ' + o.trxId + ')') + '\n' +
    'মোট বিল: ৳' + o.total;
}

function sendWhatsApp_(o) {
  if (!CONFIG.CALLMEBOT_APIKEY || !CONFIG.ADMIN_WHATSAPP) return;
  try {
    const url = 'https://api.callmebot.com/whatsapp.php?phone=' + encodeURIComponent(CONFIG.ADMIN_WHATSAPP) +
      '&text=' + encodeURIComponent(buildMessage_(o)) +
      '&apikey=' + encodeURIComponent(CONFIG.CALLMEBOT_APIKEY);
    UrlFetchApp.fetch(url, { muteHttpExceptions: true });
  } catch (err) {
    console.error('WhatsApp error: ' + err);
  }
}

function sendEmail_(o) {
  if (!CONFIG.EMAIL_TO) return;
  try { MailApp.sendEmail(CONFIG.EMAIL_TO, 'নতুন অর্ডার ' + o.orderId, buildMessage_(o)); } catch (err) { console.error(err); }
}

// একবার Run করে অনুমতি দিন ও সব ঠিক আছে কিনা দেখুন
function testSetup() {
  const sample = {
    date: new Date().toLocaleString('bn-BD'), orderId: 'TEST-' + Math.floor(Math.random() * 1000),
    customerName: 'টেস্ট কাস্টমার', phone: '01700000000', address: 'টেস্ট ঠিকানা',
    items: [{ title: 'টেস্ট পণ্য', price: 100, qty: 2 }], paymentMethod: 'COD', senderNumber: '-', trxId: '-',
    deliveryLabel: 'ঢাকার ভেতরে', subtotal: 200, discount: 0, deliveryCharge: 60, total: 260
  };
  saveOrder_(sample);
  sendWhatsApp_(sample);
  sendEmail_(sample);
}
