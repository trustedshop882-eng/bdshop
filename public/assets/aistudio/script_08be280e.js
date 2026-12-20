// =========================================================================
// Trusted Shop - Complete E-Commerce & Admin Management Script (v4)
// =========================================================================

// ১. Firebase কনফিগারেশন
const firebaseConfig = {
    apiKey: "AIzaSyBeg5w5sTX-GiZmrwwzM4tKE6_4Ukk03SY",
    authDomain: "trusted-shop-397b2.firebaseapp.com",
    databaseURL: "https://trusted-shop-397b2-default-rtdb.firebaseio.com",
    projectId: "trusted-shop-397b2",
    storageBucket: "trusted-shop-397b2.firebasestorage.app",
    messagingSenderId: "165165457662",
    appId: "1:165165457662:web:d55460e2198c14c228c5af"
};
const DB = firebaseConfig.databaseURL;

// ডিফল্ট Google Apps Script URL (অ্যাডমিন সেটিংসে বদলানো যাবে)
const GOOGLE_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwAsmPxR987xlxtXrnXRPAxDcNvkOIr5BR4AKwmoOnh25mWgvjjEkaEEjHqXUI8FZ2hGg/exec";

// প্রথমবারের জন্য ডিফল্ট অ্যাডমিন পাসওয়ার্ড (লগইন করে প্যানেল থেকে বদলে নিন)
const DEFAULT_ADMIN_PASSWORD = "Trusted@2026";

const MAIN_CATEGORIES = [
    "মোবাইল ও এক্সেসরিজ", "পার্সোনাল কেয়ার", "ফ্যাশন", "পোশাক", "মনিহারি",
    "অফিস ও স্টেশনারি", "ইলেকট্রনিক্স", "হোম ডেকোর", "বেল্ট", "মানিব্যাগ", "চশমা"
];

let SUB_CATEGORIES = {
    "ইলেকট্রনিক্স": [
        "হেডফোন ও সাউন্ড", "চার্জার ফ্যান ও মিনি ফ্যান", "মাল্টিপ্লাগ ও রিমোট",
        "ইউএসবি হাব ও গ্যাজেট", "সোল্ডারিং ও টুলস", "লাইট ও অন্যান্য"
    ]
};

// ডিফল্ট ৩৪টি প্রোডাক্ট
const defaultProducts = [
    { id: 101, title: "হেডফোন", price: 650, category: "ইলেকট্রনিক্স", subCategory: "হেডফোন ও সাউন্ড", emoji: "🎧", description: "হাই-কোয়ালিটি সাউন্ড ও ডিপ বেস সমৃদ্ধ প্রিমিয়াম হেডফোন। দীর্ঘক্ষণ ব্যবহারে আরামদায়ক এবং টেকসই।", images: [] },
    { id: 102, title: "ঘড়ি", price: 850, category: "ফ্যাশন", subCategory: "", emoji: "⌚", description: "আধুনিক ও স্টাইলিশ ডিজাইনের হাতঘড়ি। ক্যাজুয়াল ও ফরমাল সব পোশাকের সাথে মানানসই।", images: [] },
    { id: 103, title: "সব ধরনের আন্ডারগার্মেন্টস (অন্তর্বাস)", price: 250, category: "পোশাক", subCategory: "", emoji: "🩲", description: "১০০% সফট কটন ও আরামদায়ক ফেব্রিকে তৈরি সব সাইজের আন্ডারগার্মেন্টস।", images: [] },
    { id: 104, title: "ইলেকট্রনিক্স সামগ্রী", price: 500, category: "ইলেকট্রনিক্স", subCategory: "লাইট ও অন্যান্য", emoji: "🔌", description: "দৈনন্দিন ব্যবহারের প্রয়োজনীয় ও মানসম্মত বিভিন্ন ইলেকট্রনিক্স সামগ্রী।", images: [] },
    { id: 105, title: "চার্জার", price: 350, category: "মোবাইল ও এক্সেসরিজ", subCategory: "", emoji: "🔋", description: "ফাস্ট চার্জিং সাপোর্টেড নিরাপদ ও টেকসই মোবাইল চার্জার। ওভার-ভোল্টেজ প্রোটেকশন যুক্ত।", images: [] },
    { id: 106, title: "চার্জার ফ্যান এবং ছোট ফ্যান", price: 750, category: "ইলেকট্রনিক্স", subCategory: "চার্জার ফ্যান ও মিনি ফ্যান", emoji: "🌀", description: "লোডশেডিংয়ের জন্য শক্তিশালী ব্যাটারি ব্যাকআপ সমৃদ্ধ রিচার্জেবল চার্জার ফ্যান ও পোর্টেবল মিনি ফ্যান।", images: [] },
    { id: 107, title: "ক্যালকুলেটর", price: 420, category: "অফিস ও স্টেশনারি", subCategory: "", emoji: "🧮", description: "দোকান, অফিস ও শিক্ষার্থীদের হিসাব-নিকাশের জন্য নির্ভুল ও টেকসই ডিজিটাল ক্যালকুলেটর।", images: [] },
    { id: 108, title: "সানগ্লাস (চশমা)", price: 380, category: "চশমা", subCategory: "", emoji: "🕶️", description: "UV প্রোটেকশন যুক্ত স্টাইলিশ সানগ্লাস (চশমা), যা রোদের তীব্র আলো থেকে চোখকে সুরক্ষা দেয়।", images: [] },
    { id: 109, title: "ক্যাবলস (চার্জিং ও ডেটা ক্যাবল)", price: 180, category: "মোবাইল ও এক্সেসরিজ", subCategory: "", emoji: "➰", description: "Type-C, Micro USB এবং Lightning ফাস্ট চার্জিং ও হাই-স্পিড ডেটা ট্রান্সফার ক্যাবল।", images: [] },
    { id: 110, title: "পোশাক", price: 950, category: "পোশাক", subCategory: "", emoji: "👗", description: "আকর্ষণীয় ডিজাইন ও উন্নত মানের কাপড়ের তৈরি আরামদায়ক পোশাক কালেকশন।", images: [] },
    { id: 111, title: "জুয়েলারি", price: 300, category: "মনিহারি", subCategory: "", emoji: "💍", description: "নিখুঁত কারুকাজের ফ্যাশনেবল ছোট গহনা ও জুয়েলারি সামগ্রী, যেকোনো অনুষ্ঠানের জন্য উপযোগী।", images: [] },
    { id: 112, title: "রুপার গহনা", price: 1200, category: "মনিহারি", subCategory: "", emoji: "✨", description: "খাঁটি মানের রুপার তৈরি নান্দনিক ডিজাইনের গহনা, দীর্ঘদিন উজ্জ্বল থাকে।", images: [] },
    { id: 113, title: "নাকফুল (নোজপিন)", price: 150, category: "মনিহারি", subCategory: "", emoji: "💎", description: "পাথর ও মেটালের আকর্ষণীয় ডিজাইনের নাকফুল (নোজপিন), ত্বকের জন্য সম্পূর্ণ নিরাপদ।", images: [] },
    { id: 114, title: "তালা", price: 280, category: "মনিহারি", subCategory: "", emoji: "🔒", description: "মজবুত স্টিল বডির নিরাপত্তা তালা, ঘর, দোকান বা ব্যাগের সুরক্ষার জন্য নির্ভরযোগ্য।", images: [] },
    { id: 115, title: "ছোটখাটো প্রয়োজনীয় ওষুধপত্র", price: 200, category: "পার্সোনাল কেয়ার", subCategory: "", emoji: "💊", description: "প্রাথমিক চিকিৎসার প্রয়োজনীয় ফার্স্ট-এইড সামগ্রী ও সাধারণ ওষুধপত্র।", images: [] },
    { id: 116, title: "মোজা", price: 120, category: "পোশাক", subCategory: "", emoji: "🧦", description: "সফট কটন ও ঘাম শোষণকারী আরামদায়ক ফরমাল ও ক্যাজুয়াল মোজা।", images: [] },
    { id: 117, title: "গেঞ্জি (ভেস্ট)", price: 220, category: "পোশাক", subCategory: "", emoji: "🎽", description: "১০০% সুতি কাপড়ের তৈরি আরামদায়ক ও টেকসই গেঞ্জি (ভেস্ট)।", images: [] },
    { id: 118, title: "জুতা", price: 1150, category: "ফ্যাশন", subCategory: "", emoji: "👟", description: "হালকা ওজন ও মজবুত সোলের স্টাইলিশ জুতা, প্রতিদিনের হাঁটাচলায় দারুণ আরামদায়ক।", images: [] },
    { id: 119, title: "জুতার সোল (ইনসোল)", price: 150, category: "ফ্যাশন", subCategory: "", emoji: "👟", description: "পায়ের ব্যথা কমাতে ও জুতার ভেতরে বাড়তি আরামের জন্য সফট কুশন ইনসোল।", images: [] },
    { id: 120, title: "বেল্ট", price: 450, category: "বেল্ট", subCategory: "", emoji: "👖", description: "টেকসই লেদার ও মজবুত বকলেস যুক্ত স্টাইলিশ বেল্ট।", images: [] },
    { id: 121, title: "শার্ট / টি-শার্ট", price: 550, category: "পোশাক", subCategory: "", emoji: "👕", description: "কালার গ্যারান্টি সহ আরামদায়ক কটন শার্ট ও টি-শার্ট কালেকশন।", images: [] },
    { id: 122, title: "মানিব্যাগ", price: 480, category: "মানিব্যাগ", subCategory: "", emoji: "👛", description: "টাকা ও কার্ড গুছিয়ে রাখার জন্য প্রিমিয়াম মানের টেকসই মানিব্যাগ।", images: [] },
    { id: 123, title: "চাবির রিং", price: 100, category: "মনিহারি", subCategory: "", emoji: "🔑", description: "আকর্ষণীয় ও মজবুত ডিজাইনের চাবির রিং।", images: [] },
    { id: 124, title: "রিমোট", price: 250, category: "ইলেকট্রনিক্স", subCategory: "মাল্টিপ্লাগ ও রিমোট", emoji: "🎛️", description: "টিভি, এসি এবং স্মার্ট ডিভাইসের জন্য রেসপন্সিভ ও টেকসই রিমোট কন্ট্রোল।", images: [] },
    { id: 125, title: "বিছানার চাদর (সিঙ্গেল এবং ডাবল)", price: 850, category: "হোম ডেকোর", subCategory: "", emoji: "🛏️", description: "রঙ পাকা ও আরামদায়ক সুতি কাপড়ের সিঙ্গেল এবং ডাবল বিছানার চাদর (বালিশের কভারসহ)।", images: [] },
    { id: 126, title: "নেইল কাটার (নখ কাটার যন্ত্র)", price: 120, category: "পার্সোনাল কেয়ার", subCategory: "", emoji: "✂️", description: "মরিচা প্রতিরোধী স্টেইনলেস স্টিলের ধারালো নেইল কাটার।", images: [] },
    { id: 127, title: "কম্বাইন্ড মাল্টিপ্লাগ", price: 380, category: "ইলেকট্রনিক্স", subCategory: "মাল্টিপ্লাগ ও রিমোট", emoji: "🔌", description: "একসাথে একাধিক ইলেকট্রনিক ডিভাইস নিরাপদে চালানোর জন্য হেভি-ডিউটি কম্বাইন্ড মাল্টিপ্লাগ।", images: [] },
    { id: 128, title: "এন্টি কাটার", price: 90, category: "অফিস ও স্টেশনারি", subCategory: "", emoji: "🔪", description: "কাগজ, কার্টন ও প্যাকেজিং কাটার জন্য ধারালো ও নিরাপদ লক সিস্টেম যুক্ত এন্টি কাটার।", images: [] },
    { id: 129, title: "সোল্ডারিং আয়রন (তাতাল)", price: 320, category: "ইলেকট্রনিক্স", subCategory: "সোল্ডারিং ও টুলস", emoji: "🛠️", description: "দ্রুত গরম হয় এমন টেকসই ও পেশাদার মানের ইলেকট্রিক সোল্ডারিং আয়রন (তাতাল)।", images: [] },
    { id: 130, title: "রজন (রসিন)", price: 80, category: "ইলেকট্রনিক্স", subCategory: "সোল্ডারিং ও টুলস", emoji: "🟡", description: "সোল্ডারিংয়ের কাজ নিখুঁত ও পরিষ্কার করার জন্য উন্নত মানের রজন (রসিন)।", images: [] },
    { id: 131, title: "সোল্ডারিং পেস্ট", price: 110, category: "ইলেকট্রনিক্স", subCategory: "সোল্ডারিং ও টুলস", emoji: "🧪", description: "সার্কিট ও তার সহজে ঝালাই করার জন্য হাই-কোয়ালিটি সোল্ডারিং পেস্ট।", images: [] },
    { id: 132, title: "ইউএসবি হাব (USB Hub)", price: 350, category: "ইলেকট্রনিক্স", subCategory: "ইউএসবি হাব ও গ্যাজেট", emoji: "🖧", description: "কম্পিউটার বা ল্যাপটপে একসাথে একাধিক পেনড্রাইভ ও ডিভাইস যুক্ত করার হাই-স্পিড ইউএসবি হাব।", images: [] },
    { id: 133, title: "টেপ (কসটেপ / ইলেকট্রিক টেপ)", price: 60, category: "ইলেকট্রনিক্স", subCategory: "সোল্ডারিং ও টুলস", emoji: "🎞️", description: "শক্তিশালী আঠালো যুক্ত কসটেপ এবং নিরাপদ ইনসুলেশন ইলেকট্রিক টেপ।", images: [] },
    { id: 134, title: "সাদা বিছানার চাদর", price: 900, category: "হোম ডেকোর", subCategory: "", emoji: "🛏️", description: "হোটেল ও ঘরের আভিজাত্যের জন্য ধবধবে সাদা ও সফট কটন বিছানার চাদর।", images: [] }
];


let voucherData = [
    { code: "SAVE10", type: "percentage", value: 10, description: "১০% ফ্ল্যাট ডিসকাউন্ট পান!" },
    { code: "CASH200", type: "fixed", value: 200, description: "২০০ টাকা সরাসরি ক্যাশব্যাক!" }
];

let storeSettings = {
    shopName: "Trusted Shop",
    headerTagline: "আপনার বিশ্বস্ত অনলাইন শপ",
    waNumber: "8801854999250",
    merchantNumber: "01854999250",
    insideLabel: "ঢাকার ভেতরে",
    insideCharge: 60,
    outsideLabel: "সারা বাংলাদেশ",
    outsideCharge: 120,
    postofficeCharge: 30,
    showBanner: "yes",
    bannerText: "স্বাগতম আমাদের অনলাইন শপে! সেরা মানের পণ্য ও দ্রুত হোম ডেলিভারি",
    bannerImage: "",
    shopLogo: "",
    footerText: "© ২০২৬ Trusted Shop — সর্বস্বত্ব সংরক্ষিত।",
    footerImage: "",
    qrImage: "",
    siteUrl: "",
    allCatLabel: "সকল প্রোডাক্ট",
    shopAddress: "ঢাকা, বাংলাদেশ",
    googleScriptUrl: GOOGLE_SCRIPT_URL,
    fontScale: 112
};

let productData = [...defaultProducts];
let cart = [];
let adminOrders = [];
let knownOrderIds = new Set();
let newOrderIds = new Set();
let appliedVoucher = null;
let activeCategory = "all";
let activeSubCategory = "all";
let searchQuery = "";
let isAdminLoggedIn = false;
let adminAuth = null;
let ordersTimer = null;
let ordersLoadedOnce = false;
let uploadedImagesTemp = [];

// =========================================================================
// ২. হেল্পার ফাংশন
// =========================================================================
const $ = (id) => document.getElementById(id);

function esc(v) {
    return String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function toEnDigits(str) {
    return String(str || "").replace(/[০-৯]/g, (d) => "০১২৩৪৫৬৭৮৯".indexOf(d));
}

function localISO(d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

function orderDateKey(o) {
    if (o.dateISO) return o.dateISO;
    if (o.timestamp) return localISO(new Date(o.timestamp));
    return "";
}

function showToast(msg) {
    let container = $("toast-container");
    if (!container) {
        container = document.createElement("div");
        container.id = "toast-container";
        document.body.appendChild(container);
    }
    const toast = document.createElement("div");
    toast.className = "cart-toast";
    toast.textContent = msg;
    container.appendChild(toast);
    setTimeout(() => toast.classList.add("show"), 10);
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 300);
    }, 3500);
}

function beep() {
    try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.connect(g); g.connect(ac.destination);
        o.frequency.value = 880; g.gain.value = 0.15;
        o.start();
        setTimeout(() => { o.stop(); ac.close(); }, 350);
    } catch (e) { /* ব্রাউজার অনুমতি না দিলে নীরব থাকবে */ }
}

async function sha256(str) {
    const buf = new TextEncoder().encode(str);
    const hashBuffer = await crypto.subtle.digest("SHA-256", buf);
    return Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function getScriptUrl() {
    const u = (storeSettings.googleScriptUrl || "").trim();
    if (u.startsWith("http")) return u;
    return GOOGLE_SCRIPT_URL.startsWith("http") ? GOOGLE_SCRIPT_URL : "";
}

function toList(v) {
    if (!v) return [];
    return Array.isArray(v) ? v.filter(Boolean) : Object.values(v);
}

// Firebase Realtime Database (REST)
async function fbGet(path) {
    const res = await fetch(`${DB}/${path}.json`);
    if (!res.ok) throw new Error("fb get " + res.status);
    return res.json();
}
async function fbPut(path, data) {
    try {
        const res = await fetch(`${DB}/${path}.json`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });
        return res.ok;
    } catch (e) {
        console.warn("Firebase save error:", e);
        return false;
    }
}
async function fbDelete(path) {
    try {
        const res = await fetch(`${DB}/${path}.json`, { method: "DELETE" });
        return res.ok;
    } catch (e) { return false; }
}

// ছবি কমপ্রেস করে Data URL বানানো
function fileToDataURL(file, maxW = 800, type = "image/jpeg", quality = 0.75) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onload = () => {
            const img = new Image();
            img.onerror = reject;
            img.onload = () => {
                const scale = Math.min(1, maxW / img.width);
                const c = document.createElement("canvas");
                c.width = Math.max(1, Math.round(img.width * scale));
                c.height = Math.max(1, Math.round(img.height * scale));
                const ctx = c.getContext("2d");
                if (type === "image/jpeg") { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); }
                ctx.drawImage(img, 0, 0, c.width, c.height);
                resolve(c.toDataURL(type, quality));
            };
            img.src = reader.result;
        };
        reader.readAsDataURL(file);
    });
}

// =========================================================================
// ৩. দোকানের সেটিংস লাইভ প্রয়োগ (হেডার, ব্যানার, ফুটার, ডেলিভারি চার্জ)
// =========================================================================
function currentSiteUrl() {
    const u = (storeSettings.siteUrl || "").trim();
    if (u && u !== "https://workers.dev") return u;
    return (location.origin && location.origin !== "null") ? location.origin : "";
}

function applySettings() {
    const s = storeSettings;
    document.documentElement.style.fontSize = (16 * (Number(s.fontScale) || 112) / 100) + "px";
    document.title = s.shopName || "Trusted Shop";

    $("display-shop-name").textContent = s.shopName || "";
    $("display-header-tagline").textContent = s.headerTagline || "";
    $("display-header-tagline").style.display = s.headerTagline ? "block" : "none";

    const logo = $("display-shop-logo");
    if (s.shopLogo) { logo.src = s.shopLogo; logo.style.display = "block"; } else { logo.style.display = "none"; }

    // ব্যানার (ছবি ও লেখা অন/অফ)
    const bannerSec = $("banner-section");
    const bImg = $("display-banner-img");
    const bTxt = $("display-banner-text");
    bannerSec.style.display = s.showBanner === "no" ? "none" : "block";
    if (s.bannerImage) { bImg.src = s.bannerImage; bImg.style.display = "block"; } else { bImg.style.display = "none"; }
    bTxt.textContent = s.bannerText || "";
    bTxt.style.display = s.bannerText ? "block" : "none";

    // ফুটার
    const fImg = $("display-footer-img");
    if (s.footerImage) { fImg.src = s.footerImage; fImg.style.display = "block"; } else { fImg.style.display = "none"; }
    $("display-footer-text").textContent = s.footerText || "";
    const qr = $("display-footer-qr");
    const url = currentSiteUrl();
    if (s.qrImage) {
        qr.src = s.qrImage; qr.parentElement.style.display = "inline-block";
    } else if (url) {
        qr.src = "https://api.qrserver.com/v1/create-qr-code/?size=200x200&margin=4&data=" + encodeURIComponent(url);
        qr.parentElement.style.display = "inline-block";
    } else {
        qr.parentElement.style.display = "none";
    }

    // WhatsApp ও পেমেন্ট নম্বর
    $("whatsapp-help-link").href = "https://wa.me/" + String(s.waNumber || "").replace(/\D/g, "");
    $("display-merchant-number").textContent = s.merchantNumber || "";

    // ডেলিভারি লেবেল ও চার্জ
    $("text-inside-label").textContent = s.insideLabel || "";
    $("label-inside-charge").textContent = s.insideCharge;
    $("text-outside-label").textContent = s.outsideLabel || "";
    $("label-outside-charge").textContent = s.outsideCharge;
    $("label-postoffice-charge").textContent = s.postofficeCharge;

    renderCategories();
    renderProducts();
    calculateBill();
}

async function saveSettings() {
    const ok = await fbPut("settings", storeSettings);
    if (!ok) showToast("⚠ Firebase-এ সেভ হয়নি (ইন্টারনেট/Rules চেক করুন)। শুধু এই পেজে পরিবর্তন দেখাচ্ছে।");
    return ok;
}

// =========================================================================
// ৪. ক্যাটাগরি, সার্চ ও প্রোডাক্ট রেন্ডারিং
// =========================================================================
function ensureSearchAndSubBars() {
    const catBox = $("category-tabs-container");
    if (!catBox) return;
    if (!$("product-search-input")) {
        const wrap = document.createElement("div");
        wrap.className = "search-bar-container";
        wrap.innerHTML = `<span class="search-icon">🔍</span><input type="text" id="product-search-input" placeholder="প্রোডাক্টের নাম লিখে খুঁজুন..."><button type="button" class="clear-search-btn" style="display:none;">✕</button>`;
        catBox.insertAdjacentElement("beforebegin", wrap);
    }
    if (!document.querySelector(".sub-category-tabs")) {
        const sub = document.createElement("div");
        sub.className = "sub-category-tabs";
        sub.style.display = "none";
        catBox.insertAdjacentElement("afterend", sub);
    }
}

function renderCategories() {
    const catBox = $("category-tabs-container");
    if (!catBox) return;
    let html = `<button type="button" class="tab-btn ${activeCategory === "all" ? "active" : ""}" data-cat="all">${esc(storeSettings.allCatLabel || "সকল প্রোডাক্ট")}</button>`;
    MAIN_CATEGORIES.forEach((cat) => {
        html += `<button type="button" class="tab-btn ${activeCategory === cat ? "active" : ""}" data-cat="${esc(cat)}">${esc(cat)}</button>`;
    });
    catBox.innerHTML = html;

    const subBox = document.querySelector(".sub-category-tabs");
    if (!subBox) return;
    const subs = SUB_CATEGORIES[activeCategory] || [];
    if (activeCategory !== "all" && subs.length > 0) {
        subBox.style.display = "flex";
        let subHtml = `<button type="button" class="sub-tab-btn ${activeSubCategory === "all" ? "active" : ""}" data-sub="all">সব ${esc(activeCategory)}</button>`;
        subs.forEach((sub) => {
            subHtml += `<button type="button" class="sub-tab-btn ${activeSubCategory === sub ? "active" : ""}" data-sub="${esc(sub)}">${esc(sub)}</button>`;
        });
        subBox.innerHTML = subHtml;
    } else {
        subBox.style.display = "none";
    }
}

function selectCategory(cat) {
    activeCategory = cat;
    activeSubCategory = "all";
    renderCategories();
    renderProducts();
}

function selectSubCategory(sub) {
    activeSubCategory = sub;
    renderCategories();
    renderProducts();
}

function renderProducts() {
    const grid = $("product-container");
    if (!grid) return;
    const q = searchQuery.toLowerCase();
    const filtered = productData.filter((p) => {
        const matchCat = activeCategory === "all" || p.category === activeCategory;
        const matchSub = activeSubCategory === "all" || p.subCategory === activeSubCategory;
        const matchSearch = !q || (p.title || "").toLowerCase().includes(q) || (p.description || "").toLowerCase().includes(q);
        return matchCat && matchSub && matchSearch;
    });

    if (filtered.length === 0) {
        grid.innerHTML = `<div style="grid-column:1/-1; text-align:center; padding:30px; color:#64748b;">কোনো প্রোডাক্ট পাওয়া যায়নি।</div>`;
        return;
    }

    grid.innerHTML = filtered.map((p) => {
        const imgs = p.images || [];
        const media = imgs.length
            ? `<img src="${esc(imgs[0])}" alt="${esc(p.title)}" loading="lazy"><span class="click-hint">বিস্তারিত</span>`
            : `<div class="product-placeholder-img">${esc(p.emoji || "🎁")}</div><span class="click-hint">বিস্তারিত</span>`;
        return `
            <div class="product-card">
                <div class="product-media-box" style="cursor:pointer;" data-open="${p.id}">${media}</div>
                <h4 style="cursor:pointer;" data-open="${p.id}">${esc(p.title)}</h4>
                <div style="text-align:center; font-weight:700; color:#db2777; margin-bottom:4px;">৳ ${esc(p.price)}</div>
                <p class="product-short-desc">${esc(p.description || "")}</p>
                <button type="button" class="add-cart-btn" data-add="${p.id}">🛒 কার্টে যোগ করুন</button>
            </div>`;
    }).join("");
}

function openProductModal(id) {
    const p = productData.find((item) => item.id === id);
    const modal = $("details-modal");
    if (!p || !modal) return;
    modal.style.display = "flex";
    const imgs = p.images || [];
    const mediaBox = $("modal-main-media");
    const thumbBox = $("modal-thumb-gallery");
    $("modal-title").textContent = p.title;
    $("modal-price").textContent = `৳ ${p.price}`;
    $("modal-description").textContent = p.description || "";
    const badge = $("modal-category-badge");
    badge.textContent = p.subCategory ? `${p.category} › ${p.subCategory}` : (p.category || "");
    badge.style.display = p.category ? "inline-block" : "none";
    $("modal-add-cart-btn").onclick = () => { addToCart(p.id); modal.style.display = "none"; };

    mediaBox.innerHTML = imgs.length
        ? `<img src="${esc(imgs[0])}" alt="${esc(p.title)}">`
        : `<div style="font-size:90px;">${esc(p.emoji || "🎁")}</div>`;

    if (imgs.length > 1) {
        thumbBox.style.display = "flex";
        thumbBox.innerHTML = imgs.map((img, i) => `<div class="thumb-item" data-i="${i}"><img src="${esc(img)}" alt=""></div>`).join("");
        thumbBox.querySelectorAll(".thumb-item").forEach((el) => {
            el.onclick = () => { mediaBox.innerHTML = `<img src="${esc(imgs[Number(el.dataset.i)])}" alt="">`; };
        });
    } else {
        thumbBox.style.display = "none";
    }
}

function closeModal() {
    $("details-modal").style.display = "none";
}

// =========================================================================
// ৫. কার্ট, বিল ও চেকআউট
// =========================================================================
function toggleCartPanel() {
    const panel = $("cart-panel-box");
    const open = panel.style.display === "none";
    panel.style.display = open ? "block" : "none";
    if (open) panel.scrollIntoView({ behavior: "smooth" });
}

function addToCart(id) {
    const p = productData.find((item) => item.id === id);
    if (!p) return;
    const existing = cart.find((item) => item.id === id);
    if (existing) existing.qty += 1;
    else cart.push({ id: p.id, title: p.title, price: Number(p.price) || 0, qty: 1 });
    updateCartUI();
    showToast(`✅ "${p.title}" কার্টে যোগ হয়েছে!`);
}

function updateCartQty(id, delta) {
    const idx = cart.findIndex((item) => item.id === id);
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) cart.splice(idx, 1);
    updateCartUI();
}

function updateCartUI() {
    const totalCount = cart.reduce((sum, item) => sum + item.qty, 0);
    $("cart-count").textContent = totalCount;
    $("float-cart-count").textContent = totalCount;

    const box = $("cart-items-list");
    if (cart.length === 0) {
        box.innerHTML = `<p style="text-align:center; color:#64748b; padding:12px;">আপনার কার্ট বর্তমানে খালি।</p>`;
    } else {
        box.innerHTML = cart.map((item) => `
            <div style="display:flex; justify-content:space-between; align-items:center; padding:8px 0; border-bottom:1px solid #e2e8f0; gap:8px;">
                <div>
                    <strong>${esc(item.title)}</strong><br>
                    <small style="color:#64748b;">৳ ${item.price} x ${item.qty} = ৳ ${item.price * item.qty}</small>
                </div>
                <div style="display:flex; align-items:center; gap:8px;">
                    <button type="button" data-qty="-1" data-id="${item.id}" style="width:32px; height:32px; border:1px solid #cbd5e1; border-radius:6px; cursor:pointer; font-size:1.1rem;">-</button>
                    <span style="font-weight:700;">${item.qty}</span>
                    <button type="button" data-qty="1" data-id="${item.id}" style="width:32px; height:32px; border:1px solid #cbd5e1; border-radius:6px; cursor:pointer; font-size:1.1rem;">+</button>
                </div>
            </div>`).join("");
    }
    calculateBill();
}

function calculateBill() {
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
    let discount = 0;
    if (appliedVoucher && subtotal > 0) {
        discount = appliedVoucher.type === "percentage"
            ? Math.round((subtotal * Number(appliedVoucher.value)) / 100)
            : Math.min(subtotal, Number(appliedVoucher.value));
    }
    const delRadio = document.querySelector('input[name="delivery"]:checked');
    const delVal = delRadio ? delRadio.value : "inside";
    let deliveryCharge = Number(storeSettings.insideCharge);
    if (delVal === "outside") deliveryCharge = Number(storeSettings.outsideCharge);
    if (delVal === "postoffice") deliveryCharge = Number(storeSettings.postofficeCharge);
    if (!Number.isFinite(deliveryCharge)) deliveryCharge = 0;
    if (subtotal === 0) deliveryCharge = 0;
    const total = Math.max(0, subtotal - discount + deliveryCharge);

    $("summary-subtotal").textContent = subtotal;
    $("summary-discount").textContent = discount;
    $("summary-delivery").textContent = deliveryCharge;
    $("summary-total").textContent = total;
    return { subtotal, discount, deliveryCharge, total, delVal };
}

function applyPromoCode() {
    const code = $("promo-code-input").value.trim().toUpperCase();
    const msgEl = $("promo-msg");
    const found = voucherData.find((v) => String(v.code).toUpperCase() === code);
    if (found) {
        appliedVoucher = found;
        msgEl.style.color = "#16a34a";
        msgEl.textContent = `✅ ভাউচার "${found.code}" অ্যাপ্লাই হয়েছে! (${found.description})`;
    } else {
        appliedVoucher = null;
        msgEl.style.color = "#dc2626";
        msgEl.textContent = "❌ সঠিক ভাউচার কোড নয়।";
    }
    calculateBill();
}

function handlePaymentChange() {
    const online = $("pay-online").checked;
    $("online-payment-fields").style.display = online ? "block" : "none";
}

function handleDeliveryChange() {
    const isPost = document.querySelector('input[name="delivery"]:checked')?.value === "postoffice";
    $("postoffice-cod-warning").style.display = isPost ? "block" : "none";
    if (isPost) {
        $("pay-online").checked = true;
        $("pay-cod").disabled = true;
        $("cod-option-label").style.opacity = "0.5";
    } else {
        $("pay-cod").disabled = false;
        $("cod-option-label").style.opacity = "1";
    }
    handlePaymentChange();
    calculateBill();
}

// চেকআউট ফর্মে অটো-নেক্সট (Auto-Focus)
function setupAutoFocus() {
    const nameEl = $("user-name");
    const phoneEl = $("user-phone");
    const addrEl = $("user-address");
    const senderEl = $("sender-phone");
    const trxEl = $("trx-id");

    const afterAddress = () => {
        if ($("pay-online").checked && $("online-payment-fields").style.display !== "none") {
            senderEl.focus();
        } else {
            const btn = $("submit-order-btn");
            btn.scrollIntoView({ behavior: "smooth", block: "center" });
            btn.focus({ preventScroll: true });
        }
    };

    // নাম লেখা শেষে Enter / কিবোর্ডের Next চাপলেই মোবাইল ঘরে যাবে
    nameEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            if (nameEl.value.trim().length >= 2) phoneEl.focus();
        }
    });

    // মোবাইল নম্বর: বাংলা সংখ্যা ইংরেজিতে বদলে ঠিক ১১ ডিজিট হলেই ঠিকানার ঘরে যাবে
    const phoneAuto = (el, next) => {
        el.addEventListener("input", () => {
            let v = toEnDigits(el.value).replace(/\D/g, "");
            if (v.length > 11) v = v.slice(0, 11);
            if (v !== el.value) el.value = v;
            if (v.length === 11) next();
        });
    };
    phoneAuto(phoneEl, () => addrEl.focus());
    phoneAuto(senderEl, () => trxEl.focus());

    // ঠিকানা: Enter চাপলে পরের ঘরে (নতুন লাইন লাগলে Shift+Enter)
    addrEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            if (addrEl.value.trim().length >= 5) afterAddress();
        }
    });
}

function successBox(order, saved) {
    const old = document.querySelector(".success-overlay");
    if (old) old.remove();
    const items = order.items.map((i) => `${i.title} x${i.qty}`).join(", ");
    const waText = `অর্ডার ${order.orderId}\nনাম: ${order.customerName}\nমোবাইল: ${order.phone}\nঠিকানা: ${order.address}\nপণ্য: ${items}\nমোট: ৳${order.total}`;
    const wa = "https://wa.me/" + String(storeSettings.waNumber || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(waText);
    const box = document.createElement("div");
    box.className = "success-overlay";
    box.innerHTML = `
        <div class="success-box">
            <h3>🎉 ধন্যবাদ ${esc(order.customerName)}!</h3>
            <div>আপনার অর্ডার গৃহীত হয়েছে</div>
            <div class="oid">${esc(order.orderId)}</div>
            <div>সর্বমোট বিল: <strong>৳ ${order.total}</strong></div>
            ${saved ? "" : `<p style="color:#dc2626; margin-top:8px;">⚠ ইন্টারনেট সমস্যায় অর্ডার সার্ভারে যায়নি। নিচের বাটনে WhatsApp-এ অর্ডারটি পাঠিয়ে দিন।</p>`}
            <a href="${wa}" target="_blank" rel="noopener">💬 WhatsApp-এ অর্ডারের কপি পাঠান</a>
            <button type="button">ঠিক আছে</button>
        </div>`;
    box.querySelector("button").onclick = () => box.remove();
    document.body.appendChild(box);
}

async function sendToGoogleScript(payload) {
    const url = getScriptUrl();
    if (!url) return false;
    try {
        await Promise.race([
            fetch(url, {
                method: "POST",
                mode: "no-cors",
                keepalive: true,
                headers: { "Content-Type": "text/plain;charset=utf-8" },
                body: JSON.stringify(payload)
            }),
            new Promise((r) => setTimeout(r, 8000))
        ]);
        return true;
    } catch (err) {
        console.warn("Google Script warning:", err);
        return false;
    }
}

async function handleOrderSubmit(e) {
    if (e) e.preventDefault();
    if (cart.length === 0) { showToast("⚠ আপনার কার্ট খালি! আগে প্রোডাক্ট যোগ করুন।"); return; }

    const customerName = $("user-name").value.trim();
    const phone = toEnDigits($("user-phone").value).replace(/\D/g, "");
    const address = $("user-address").value.trim();
    if (!customerName || !phone || !address) { showToast("⚠ অনুগ্রহ করে নাম, মোবাইল নম্বর এবং ঠিকানা পূরণ করুন।"); return; }
    if (!/^01\d{9}$/.test(phone)) { showToast("⚠ মোবাইল নম্বর ১১ ডিজিটের (01XXXXXXXXX) হতে হবে।"); $("user-phone").focus(); return; }

    const paymentMethod = document.querySelector('input[name="payment_method"]:checked')?.value || "COD";
    const senderNumber = toEnDigits($("sender-phone").value).replace(/\D/g, "");
    const trxId = $("trx-id").value.trim();
    const bill = calculateBill();

    if (bill.delVal === "postoffice" && paymentMethod === "COD") { showToast("⚠ পোস্ট অফিস ডেলিভারিতে অগ্রিম বিকাশ/নগদ পেমেন্ট বাধ্যতামূলক।"); return; }
    if (paymentMethod !== "COD" && (!senderNumber || !trxId)) { showToast("⚠ বিকাশ/নগদ নম্বর এবং Transaction ID দিন।"); return; }

    const submitBtn = $("submit-order-btn");
    submitBtn.disabled = true;
    submitBtn.textContent = "অর্ডার প্রসেস হচ্ছে...";

    const now = new Date();
    let orderId;
    do { orderId = "ORD-" + Math.floor(100000 + Math.random() * 900000); } while (adminOrders.some((o) => o.orderId === orderId));

    const deliveryLabel = bill.delVal === "inside" ? storeSettings.insideLabel
        : bill.delVal === "outside" ? storeSettings.outsideLabel : "পোস্ট অফিস";

    const order = {
        orderId,
        timestamp: now.getTime(),
        dateISO: localISO(now),
        date: now.toLocaleString("bn-BD"),
        customerName, phone, address,
        items: cart.map((i) => ({ ...i })),
        paymentMethod,
        senderNumber: paymentMethod === "COD" ? "-" : senderNumber,
        trxId: paymentMethod === "COD" ? "-" : trxId,
        deliveryMethod: bill.delVal,
        deliveryLabel,
        subtotal: bill.subtotal,
        discount: bill.discount,
        deliveryCharge: bill.deliveryCharge,
        total: bill.total,
        voucherCode: appliedVoucher ? appliedVoucher.code : "",
        status: "নতুন"
    };

    // অ্যাডমিন প্যানেলের জন্য লোকাল মেমোরি + লোকাল স্টোরেজ
    adminOrders.unshift(order);
    knownOrderIds.add(order.orderId);
    try { localStorage.setItem("trusted_shop_orders", JSON.stringify(adminOrders.slice(0, 300))); } catch (err) { /* ignore */ }

    // একসাথে: Firebase (অ্যাডমিন প্যানেল) + Google Apps Script (Sheet ও WhatsApp)
    const [fbOk, gsOk] = await Promise.all([fbPut(`orders/${order.orderId}`, order), sendToGoogleScript(order)]);

    submitBtn.disabled = false;
    submitBtn.textContent = "অর্ডার কনফার্ম করুন";

    cart = [];
    appliedVoucher = null;
    $("order-form").reset();
    $("promo-msg").textContent = "";
    handleDeliveryChange();
    updateCartUI();
    $("cart-panel-box").style.display = "none";

    if (isAdminLoggedIn) {
        newOrderIds.add(order.orderId);
        notifyNewOrders([order]);
        renderAdminOrders();
        updateAdminDashboardStats();
    }
    successBox(order, fbOk || gsOk);
}

// =========================================================================
// ৬. অ্যাডমিন লগইন, পাসওয়ার্ড (ভাসমান ডিসপ্লে ও পরিবর্তন)
// =========================================================================
async function loadAdminAuth() {
    let a = null;
    try { a = await fbGet("adminAuth"); } catch (e) { /* offline */ }
    if (!a || !a.hash) {
        try { a = JSON.parse(localStorage.getItem("ts_admin_auth") || "null"); } catch (e) { a = null; }
    }
    if (!a || !a.hash) {
        a = { hash: await sha256(DEFAULT_ADMIN_PASSWORD), plain: DEFAULT_ADMIN_PASSWORD, showFloat: true };
    }
    adminAuth = a;
}

async function openLoginModal() {
    $("login-msg").textContent = "";
    $("login-password").value = "";
    $("login-overlay").style.display = "flex";
    await loadAdminAuth();
    const badge = $("float-pass-badge");
    if (adminAuth.showFloat !== false && adminAuth.plain) {
        $("float-pass-text").textContent = adminAuth.plain;
        badge.style.display = "block";
    } else {
        badge.style.display = "none";
    }
    setTimeout(() => $("login-password").focus(), 50);
}

function closeLoginModal() {
    $("login-overlay").style.display = "none";
    $("float-pass-badge").style.display = "none";
}

async function submitLogin() {
    if (!adminAuth) await loadAdminAuth();
    const pass = $("login-password").value;
    if (!pass) { $("login-msg").textContent = "পাসওয়ার্ড লিখুন।"; return; }
    const hashed = await sha256(pass);
    if (hashed !== adminAuth.hash) {
        $("login-msg").textContent = "❌ ভুল পাসওয়ার্ড!";
        return;
    }
    isAdminLoggedIn = true;
    closeLoginModal();
    $("admin-panel-box").style.display = "block";
    fillAdminForms();
    renderAdminProducts();
    renderVoucherList();
    renderCategoryTree();
    $("pw-show-float").checked = adminAuth.showFloat !== false;
    await refreshOrders(false);
    switchAdminTab("vouchers", document.querySelectorAll(".admin-tile")[1]);
    startOrdersPolling();
    $("admin-panel-box").scrollIntoView({ behavior: "smooth" });
    showToast("✅ অ্যাডমিন লগইন সফল হয়েছে!");
}

function handleAdminLogin() {
    const panel = $("admin-panel-box");
    if (isAdminLoggedIn) {
        panel.style.display = panel.style.display === "none" ? "block" : "none";
        return;
    }
    openLoginModal();
}

function logoutAdmin() {
    isAdminLoggedIn = false;
    stopOrdersPolling();
    $("admin-panel-box").style.display = "none";
    showToast("🔒 অ্যাডমিন প্যানেল লগআউট করা হয়েছে।");
}

async function handlePasswordChange(e) {
    e.preventDefault();
    const cur = $("pw-current").value;
    const n1 = $("pw-new").value;
    const n2 = $("pw-new2").value;
    const showFloat = $("pw-show-float").checked;

    if ((await sha256(cur)) !== adminAuth.hash) { showToast("❌ বর্তমান পাসওয়ার্ড ভুল।"); return; }
    if (n1.length < 4) { showToast("⚠ নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।"); return; }
    if (n1 !== n2) { showToast("⚠ দুইবার লেখা নতুন পাসওয়ার্ড মেলেনি।"); return; }

    const auth = { hash: await sha256(n1), showFloat };
    if (showFloat) auth.plain = n1; // শুধু ভাসমান ডিসপ্লে চালু থাকলেই আসল পাসওয়ার্ড সেভ থাকবে
    const ok = await fbPut("adminAuth", auth);
    try { localStorage.setItem("ts_admin_auth", JSON.stringify(auth)); } catch (err) { /* ignore */ }
    adminAuth = auth;
    $("password-change-form").reset();
    $("pw-show-float").checked = showFloat;
    showToast(ok ? "✅ পাসওয়ার্ড পরিবর্তন হয়েছে।" : "⚠ শুধু এই ডিভাইসে সেভ হয়েছে (Firebase-এ যায়নি)।");
}

// =========================================================================
// ৭. অ্যাডমিন ট্যাব, ড্যাশবোর্ড ও অর্ডার ম্যানেজমেন্ট
// =========================================================================
function switchAdminTab(tabName, tileEl) {
    document.querySelectorAll(".admin-tile").forEach((el) => el.classList.remove("active-tile", "active"));
    if (tileEl) tileEl.classList.add("active-tile");
    document.querySelectorAll(".admin-tab-content").forEach((tab) => { tab.style.display = "none"; });
    const target = $(`admin-tab-${tabName}`);
    if (target) target.style.display = "block";
    if (tabName === "vouchers") {
        newOrderIds.clear();
        updateOrderTileBadge();
        renderAdminOrders();
    }
}

function updateAdminDashboardStats() {
    $("dash-total-orders").textContent = adminOrders.length;
    $("dash-total-sales").textContent = adminOrders.reduce((s, o) => s + (Number(o.total) || 0), 0);
}

function updateOrderTileBadge() {
    const tile = document.querySelectorAll(".admin-tile")[1];
    if (!tile) return;
    const base = "🖨 প্রিন্ট ও অর্ডার";
    tile.innerHTML = base + (newOrderIds.size ? `<span class="new-order-dot">${newOrderIds.size} নতুন</span>` : "");
}

function notifyNewOrders(list) {
    if (!list.length) return;
    beep();
    if (list.length > 3) showToast(`🔔 ${list.length} টি নতুন অর্ডার এসেছে!`);
    else list.forEach((o) => showToast(`🔔 নতুন অর্ডার ${o.orderId}: ${o.customerName} — ৳ ${o.total}`));
    updateOrderTileBadge();
}

async function refreshOrders(manual) {
    try {
        const data = await fbGet("orders");
        const list = toList(data).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
        const fresh = list.filter((o) => !knownOrderIds.has(o.orderId));
        const firstLoad = !ordersLoadedOnce;
        ordersLoadedOnce = true;
        adminOrders = list;
        list.forEach((o) => knownOrderIds.add(o.orderId));
        if (!firstLoad && fresh.length) {
            fresh.forEach((o) => newOrderIds.add(o.orderId));
            notifyNewOrders(fresh);
        }
        if (manual) showToast("🔄 অর্ডার তালিকা আপডেট হয়েছে।");
    } catch (e) {
        if (!adminOrders.length) {
            try { adminOrders = JSON.parse(localStorage.getItem("trusted_shop_orders") || "[]"); } catch (err) { adminOrders = []; }
        }
        if (manual) showToast("⚠ অর্ডার লোড করা যায়নি (ইন্টারনেট/Firebase Rules চেক করুন)।");
    }
    updateAdminDashboardStats();
    renderAdminOrders();
}

function startOrdersPolling() {
    stopOrdersPolling();
    ordersTimer = setInterval(() => { if (isAdminLoggedIn) refreshOrders(false); }, 15000);
}
function stopOrdersPolling() {
    if (ordersTimer) clearInterval(ordersTimer);
    ordersTimer = null;
}

function setOrderDateToday() { $("order-date-filter").value = localISO(new Date()); renderAdminOrders(); }
function clearOrderDate() { $("order-date-filter").value = ""; renderAdminOrders(); }

function filteredOrders() {
    const d = $("order-date-filter").value;
    return d ? adminOrders.filter((o) => orderDateKey(o) === d) : adminOrders.slice();
}

function renderAdminOrders() {
    const box = $("admin-orders-container");
    if (!box) return;
    const list = filteredOrders();
    const d = $("order-date-filter").value;
    const total = list.reduce((s, o) => s + (Number(o.total) || 0), 0);
    $("day-stats").textContent = `${d ? "📅 " + d : "📅 সব তারিখ"} — মোট অর্ডার: ${list.length} টি | মোট টাকা: ৳ ${total}`;

    if (!list.length) {
        box.innerHTML = `<p style="text-align:center; color:#64748b; padding:16px;">এই তারিখে কোনো অর্ডার নেই।</p>`;
        return;
    }
    box.innerHTML = list.map((o) => {
        const items = (o.items || []).map((i) => `${esc(i.title)} × ${i.qty}`).join(", ");
        const pay = o.paymentMethod === "COD" ? "ক্যাশ অন ডেলিভারি" : `${esc(o.paymentMethod)} (প্রেরক: ${esc(o.senderNumber)}, TrxID: ${esc(o.trxId)})`;
        return `
        <div class="invoice-card ${newOrderIds.has(o.orderId) ? "is-new" : ""}">
            <div class="invoice-header">
                <div><strong>${esc(o.orderId)}</strong><div class="order-meta">${esc(o.date || "")}</div></div>
                <div style="font-weight:800; font-size:1.1rem;">৳ ${esc(o.total)}</div>
            </div>
            <hr class="invoice-divider">
            <div class="order-meta">
                👤 ${esc(o.customerName)} &nbsp;|&nbsp; 📞 ${esc(o.phone)}<br>
                📍 ${esc(o.address)}<br>
                💳 ${pay}<br>
                🚚 ${esc(o.deliveryLabel || o.deliveryMethod || "")}
            </div>
            <div class="order-items-line">🛍 ${items}</div>
            <div class="order-row-actions">
                <button type="button" class="single-voucher-btn" data-act="print-voucher" data-id="${esc(o.orderId)}">🖨 ভাউচার প্রিন্ট</button>
                <button type="button" class="delete-btn" data-act="del-order" data-id="${esc(o.orderId)}">🗑 মুছুন</button>
            </div>
        </div>`;
    }).join("");
}

async function deleteOrder(id) {
    if (!confirm(`অর্ডার ${id} মুছে ফেলবেন? (Google Sheet-এর রেকর্ড মুছবে না)`)) return;
    const ok = await fbDelete(`orders/${id}`);
    if (!ok) { showToast("⚠ Firebase থেকে মোছা যায়নি।"); return; }
    adminOrders = adminOrders.filter((o) => o.orderId !== id);
    updateAdminDashboardStats();
    renderAdminOrders();
}

// =========================================================================
// ৮. বারকোড (Code 128) ও প্রিন্ট: সিঙ্গেল ভাউচার + ডেইলি সামারি
// =========================================================================
const C128 = "212222,222122,222221,121223,121322,131222,122213,122312,132212,221213,221312,231212,112232,122132,122231,113222,123122,123221,223211,221132,221231,213212,223112,312131,311222,321122,321221,312212,322112,322211,212123,212321,232121,111323,131123,131321,112313,132113,132311,211313,231113,231311,112133,112331,132131,113123,113321,133121,313121,211331,231131,213113,213311,213131,311123,311321,331121,312113,312311,332111,314111,221411,431111,111224,111422,121124,121421,141122,141221,112214,112412,122114,122411,142112,142211,241211,221114,413111,241112,134111,111242,121142,121241,114212,124112,124211,411212,421112,421211,212141,214121,412121,111143,111341,131141,114113,114311,411113,411311,113141,114131,311141,411131,211412,211214,211232,2331112".split(",");

function code128SVG(text) {
    const codes = [104];
    for (const ch of String(text)) {
        const v = ch.charCodeAt(0) - 32;
        codes.push(v >= 0 && v < 95 ? v : 0);
    }
    let sum = codes[0];
    for (let i = 1; i < codes.length; i++) sum += codes[i] * i;
    codes.push(sum % 103, 106);

    let x = 10, rects = "";
    codes.forEach((c) => {
        const pat = C128[c];
        for (let i = 0; i < pat.length; i++) {
            const w = Number(pat[i]);
            if (i % 2 === 0) rects += `<rect x="${x}" y="0" width="${w}" height="60" fill="#000"/>`;
            x += w;
        }
    });
    const width = x + 10;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 60" preserveAspectRatio="none" shape-rendering="crispEdges">${rects}</svg>`;
}

function printHTML(html) {
    const pa = $("print-area");
    pa.innerHTML = html;
    pa.style.display = "block";
    const done = () => { pa.style.display = "none"; pa.innerHTML = ""; window.removeEventListener("afterprint", done); };
    window.addEventListener("afterprint", done);
    setTimeout(() => window.print(), 200);
}

function voucherHTML(o) {
    const s = storeSettings;
    const rows = (o.items || []).map((i, idx) => `
        <tr><td>${idx + 1}</td><td>${esc(i.title)}</td><td class="r">${i.price}</td><td class="r">${i.qty}</td><td class="r">${i.price * i.qty}</td></tr>`).join("");
    const pay = o.paymentMethod === "COD" ? "ক্যাশ অন ডেলিভারি" : `${esc(o.paymentMethod)} — প্রেরক: ${esc(o.senderNumber)}, TrxID: ${esc(o.trxId)}`;
    return `
    <div class="voucher-page">
        <div class="v-head">
            <div class="v-brand">
                ${s.shopLogo ? `<img src="${esc(s.shopLogo)}" alt="">` : ""}
                <div>
                    <h2>${esc(s.shopName)}</h2>
                    <p>${esc(s.shopAddress || "")}</p>
                    <p>WhatsApp: ${esc(s.waNumber)}</p>
                </div>
            </div>
            <div class="v-barcode">${code128SVG(o.orderId)}<div>${esc(o.orderId)}</div></div>
        </div>
        <hr class="v-hr">
        <div class="v-info">
            <div><strong>অর্ডার আইডি:</strong> ${esc(o.orderId)}</div>
            <div><strong>তারিখ:</strong> ${esc(o.date || "")}</div>
            <div><strong>গ্রাহক:</strong> ${esc(o.customerName)}</div>
            <div><strong>মোবাইল:</strong> ${esc(o.phone)}</div>
            <div class="full"><strong>ঠিকানা:</strong> ${esc(o.address)}</div>
            <div><strong>পেমেন্ট:</strong> ${pay}</div>
            <div><strong>ডেলিভারি:</strong> ${esc(o.deliveryLabel || o.deliveryMethod || "")}</div>
        </div>
        <table class="v-table">
            <thead><tr><th>#</th><th>পণ্য</th><th class="r">দাম</th><th class="r">পরিমাণ</th><th class="r">মোট</th></tr></thead>
            <tbody>${rows}</tbody>
        </table>
        <div class="v-totals">
            <div><span>উপমোট:</span><span>৳ ${o.subtotal}</span></div>
            <div><span>ডিসকাউন্ট${o.voucherCode ? " (" + esc(o.voucherCode) + ")" : ""}:</span><span>- ৳ ${o.discount}</span></div>
            <div><span>ডেলিভারি চার্জ:</span><span>৳ ${o.deliveryCharge}</span></div>
            <div class="g"><span>সর্বমোট:</span><span>৳ ${o.total}</span></div>
        </div>
        <div class="v-foot">আমাদের সাথে কেনাকাটার জন্য ধন্যবাদ! — ${esc(s.footerText || "")}</div>
    </div>`;
}

function printSingleVoucher(id) {
    const o = adminOrders.find((x) => x.orderId === id);
    if (!o) return;
    printHTML(voucherHTML(o));
}

function printAllVouchers() {
    const list = filteredOrders().sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    if (!list.length) { showToast("⚠ প্রিন্ট করার মতো কোনো অর্ডার নেই।"); return; }
    printHTML(list.map(voucherHTML).join(""));
}

function printAllSummary() {
    const list = filteredOrders().sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
    if (!list.length) { showToast("⚠ প্রিন্ট করার মতো কোনো অর্ডার নেই।"); return; }
    const s = storeSettings;
    const d = $("order-date-filter").value;
    const total = list.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const rows = list.map((o, i) => {
        const t = o.timestamp ? new Date(o.timestamp).toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit" }) : "";
        return `<tr><td>${i + 1}</td><td>${esc(o.orderId)}<br>${t}</td><td>${esc(o.customerName)}<br>${esc(o.phone)}</td><td>${esc(o.address)}</td><td class="r">৳ ${o.total}</td></tr>`;
    }).join("");
    printHTML(`
    <div class="summary-page">
        <div class="summary-top">
            ${s.shopLogo ? `<img src="${esc(s.shopLogo)}" alt="">` : ""}
            <div><h2>${esc(s.shopName)} — ডেইলি অর্ডার সামারি</h2><div>${d ? "তারিখ: " + esc(d) : "সকল তারিখ"}</div></div>
        </div>
        <div class="summary-stats"><span>মোট অর্ডার: ${list.length} টি</span><span>মোট টাকা: ৳ ${total}</span></div>
        <table class="summary-table">
            <thead><tr><th>সিরিয়াল</th><th>অর্ডার আইডি / সময়</th><th>নাম ও মোবাইল</th><th>ঠিকানা</th><th class="r">মোট টাকা</th></tr></thead>
            <tbody>${rows}</tbody>
            <tfoot><tr><td colspan="4">সর্বমোট (${list.length} টি অর্ডার)</td><td class="r">৳ ${total}</td></tr></tfoot>
        </table>
    </div>`);
}

// =========================================================================
// ৯. অ্যাডমিন সেটিংস ফর্ম (শপ, হেডার-ব্যানার-ফুটার, Apps Script URL)
// =========================================================================
function fillAdminForms() {
    const s = storeSettings;
    $("set-shop-name").value = s.shopName || "";
    $("set-wa-number").value = s.waNumber || "";
    $("set-merchant-number").value = s.merchantNumber || "";
    $("set-postoffice-charge").value = s.postofficeCharge;
    $("set-inside-label").value = s.insideLabel || "";
    $("set-inside-charge").value = s.insideCharge;
    $("set-outside-label").value = s.outsideLabel || "";
    $("set-outside-charge").value = s.outsideCharge;
    $("set-shop-address").value = s.shopAddress || "";
    $("set-site-url").value = (s.siteUrl && s.siteUrl !== "https://workers.dev") ? s.siteUrl : "";
    $("set-google-script-url").value = s.googleScriptUrl || "";
    $("set-font-scale").value = String(s.fontScale || 112);

    $("set-header-tagline").value = s.headerTagline || "";
    $("set-show-banner").value = s.showBanner === "no" ? "no" : "yes";
    $("set-banner-text").value = s.bannerText || "";
    $("set-all-cat-label").value = s.allCatLabel || "সকল প্রোডাক্ট";
    $("set-footer-text").value = s.footerText || "";
    ["rm-logo", "rm-banner", "rm-footer", "rm-qr"].forEach((id) => { $(id).checked = false; });
    $("main-cat-list").innerHTML = MAIN_CATEGORIES.map((c) => `<option value="${esc(c)}"></option>`).join("");
}

async function handleStoreSettingsSubmit(e) {
    e.preventDefault();
    const s = storeSettings;
    s.shopName = $("set-shop-name").value.trim() || "Trusted Shop";
    s.waNumber = toEnDigits($("set-wa-number").value).replace(/\D/g, "");
    s.merchantNumber = toEnDigits($("set-merchant-number").value).replace(/\D/g, "");
    s.postofficeCharge = Number($("set-postoffice-charge").value) || 0;
    s.insideLabel = $("set-inside-label").value.trim();
    s.insideCharge = Number($("set-inside-charge").value) || 0;
    s.outsideLabel = $("set-outside-label").value.trim();
    s.outsideCharge = Number($("set-outside-charge").value) || 0;
    s.shopAddress = $("set-shop-address").value.trim();
    s.siteUrl = $("set-site-url").value.trim();
    s.googleScriptUrl = $("set-google-script-url").value.trim();
    s.fontScale = Number($("set-font-scale").value) || 112;
    applySettings();
    const ok = await saveSettings();
    if (ok) showToast("✅ সেটিংস সেভ ও লাইভ আপডেট হয়েছে!");
}

async function handleCatalogSettingsSubmit(e) {
    e.preventDefault();
    const s = storeSettings;
    try {
        const logo = $("set-logo-file").files[0];
        const banner = $("set-banner-file").files[0];
        const footer = $("set-footer-file").files[0];
        const qr = $("set-qr-file").files[0];
        if ($("rm-logo").checked) s.shopLogo = "";
        if ($("rm-banner").checked) s.bannerImage = "";
        if ($("rm-footer").checked) s.footerImage = "";
        if ($("rm-qr").checked) s.qrImage = "";
        if (logo) s.shopLogo = await fileToDataURL(logo, 300, "image/png");
        if (banner) s.bannerImage = await fileToDataURL(banner, 1000, "image/jpeg", 0.8);
        if (footer) s.footerImage = await fileToDataURL(footer, 800, "image/jpeg", 0.8);
        if (qr) s.qrImage = await fileToDataURL(qr, 400, "image/png");
    } catch (err) {
        showToast("⚠ ছবি পড়া যায়নি, অন্য ছবি দিন।");
        return;
    }
    s.headerTagline = $("set-header-tagline").value.trim();
    s.showBanner = $("set-show-banner").value;
    s.bannerText = $("set-banner-text").value.trim();
    s.allCatLabel = $("set-all-cat-label").value.trim() || "সকল প্রোডাক্ট";
    s.footerText = $("set-footer-text").value.trim();
    applySettings();
    ["set-logo-file", "set-banner-file", "set-footer-file", "set-qr-file"].forEach((id) => { $(id).value = ""; });
    ["rm-logo", "rm-banner", "rm-footer", "rm-qr"].forEach((id) => { $(id).checked = false; });
    const ok = await saveSettings();
    if (ok) showToast("✅ হেডার, ব্যানার ও ফুটার সেভ হয়েছে!");
}

// =========================================================================
// ১০. প্রোডাক্ট ম্যানেজমেন্ট
// =========================================================================
function updateSubDropdown(selected = "") {
    const val = $("prod-category").value.trim();
    const wrap = $("prod-subcategory-wrapper");
    const sel = $("prod-subcategory");
    const subs = SUB_CATEGORIES[val] || [];
    if (subs.length) {
        wrap.style.display = "block";
        sel.innerHTML = `<option value="">-- সাধারণ --</option>` + subs.map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join("");
        sel.value = selected || "";
    } else {
        wrap.style.display = "none";
        sel.value = "";
    }
}

function setupSubCategoryDropdown() {
    const catInput = $("prod-category");
    if (!catInput || $("prod-subcategory-wrapper")) return;
    const wrap = document.createElement("div");
    wrap.id = "prod-subcategory-wrapper";
    wrap.style.display = "none";
    wrap.innerHTML = `<label for="prod-subcategory">সাব-ক্যাটাগরি নির্বাচন করুন:</label><select id="prod-subcategory"></select>`;
    catInput.insertAdjacentElement("afterend", wrap);
    catInput.addEventListener("input", () => updateSubDropdown());
    catInput.addEventListener("change", () => updateSubDropdown());
}

function renderImagePreview() {
    $("image-preview-strip").innerHTML = uploadedImagesTemp.map((src, i) =>
        `<div class="preview-thumb"><img src="${esc(src)}" alt=""><span data-rm-img="${i}">×</span></div>`).join("");
}

function resetProductForm() {
    $("product-manage-form").reset();
    $("edit-prod-id").value = "";
    $("prod-emoji").value = "🎁";
    uploadedImagesTemp = [];
    renderImagePreview();
    updateSubDropdown();
    $("product-form-heading").textContent = "➕ নতুন প্রোডাক্ট যুক্ত করুন";
    $("save-prod-btn").textContent = "প্রোডাক্ট সেভ করুন";
    $("cancel-edit-btn").style.display = "none";
}

function editProduct(id) {
    const p = productData.find((x) => x.id === id);
    if (!p) return;
    $("edit-prod-id").value = p.id;
    $("prod-title").value = p.title || "";
    $("prod-price").value = p.price;
    $("prod-category").value = p.category || "";
    $("prod-emoji").value = p.emoji || "🎁";
    $("prod-description").value = p.description || "";
    uploadedImagesTemp = [...(p.images || [])];
    renderImagePreview();
    updateSubDropdown(p.subCategory || "");
    $("product-form-heading").textContent = "✏️ প্রোডাক্ট এডিট করুন";
    $("save-prod-btn").textContent = "পরিবর্তন সেভ করুন";
    $("cancel-edit-btn").style.display = "block";
    $("product-manage-form").scrollIntoView({ behavior: "smooth" });
}

async function saveProducts() {
    const ok = await fbPut("products", productData);
    if (!ok) showToast("⚠ Firebase-এ সেভ হয়নি (ছবি বেশি বড় হতে পারে বা Rules সমস্যা)।");
    return ok;
}

async function handleProductSubmit(e) {
    e.preventDefault();
    const editId = Number($("edit-prod-id").value) || 0;
    const prod = {
        id: editId || (productData.reduce((m, p) => Math.max(m, Number(p.id) || 0), 100) + 1),
        title: $("prod-title").value.trim(),
        price: Number($("prod-price").value) || 0,
        category: $("prod-category").value.trim(),
        subCategory: ($("prod-subcategory") && $("prod-subcategory").value) || "",
        emoji: $("prod-emoji").value.trim() || "🎁",
        description: $("prod-description").value.trim(),
        images: [...uploadedImagesTemp]
    };
    if (!prod.title || !prod.category) { showToast("⚠ নাম ও ক্যাটাগরি দিন।"); return; }

    if (editId) productData = productData.map((p) => (p.id === editId ? prod : p));
    else productData.push(prod);

    renderProducts();
    renderAdminProducts();
    const ok = await saveProducts();
    resetProductForm();
    if (ok) showToast(editId ? "✅ প্রোডাক্ট আপডেট হয়েছে!" : "✅ নতুন প্রোডাক্ট যুক্ত হয়েছে!");
}

async function deleteProduct(id) {
    const p = productData.find((x) => x.id === id);
    if (!p || !confirm(`"${p.title}" মুছে ফেলবেন?`)) return;
    productData = productData.filter((x) => x.id !== id);
    renderProducts();
    renderAdminProducts();
    if (await saveProducts()) showToast("🗑 প্রোডাক্ট মুছে ফেলা হয়েছে।");
}

function renderAdminProducts() {
    const box = $("admin-product-list");
    if (!box) return;
    box.innerHTML = productData.map((p) => `
        <div class="admin-prod-item">
            <div class="admin-prod-info">
                ${(p.images || []).length ? `<img src="${esc(p.images[0])}" alt="">` : `<span style="font-size:2rem;">${esc(p.emoji || "🎁")}</span>`}
                <div><strong>${esc(p.title)}</strong><br><small>৳ ${esc(p.price)} · ${esc(p.category)}${p.subCategory ? " › " + esc(p.subCategory) : ""}</small></div>
            </div>
            <div class="admin-prod-actions">
                <button type="button" class="edit-btn" data-act="edit-prod" data-id="${p.id}">এডিট</button>
                <button type="button" class="delete-btn" data-act="del-prod" data-id="${p.id}">মুছুন</button>
            </div>
        </div>`).join("");
}

// =========================================================================
// ১১. ভাউচার (কুপন) ও সাব-ক্যাটাগরি সেটআপ
// =========================================================================
function initExtraAdminOptions() {
    const tilesGrid = document.querySelector(".admin-tiles-grid");
    const adminPanel = $("admin-panel-box");
    if (!tilesGrid || $("tile-voucher-manage")) return;

    const mkTile = (id, text, tab) => {
        const t = document.createElement("div");
        t.id = id; t.className = "admin-tile"; t.textContent = text;
        t.onclick = () => switchAdminTab(tab, t);
        tilesGrid.appendChild(t);
    };
    mkTile("tile-voucher-manage", "🏷️ কুপন ও ডিসকাউন্ট", "promo_manage");
    mkTile("tile-cat-manage", "📂 ক্যাটাগরি সেটআপ", "cat_manage");

    const promo = document.createElement("div");
    promo.id = "admin-tab-promo_manage";
    promo.className = "admin-tab-content admin-form";
    promo.style.display = "none";
    promo.innerHTML = `
        <h4>🏷️ নতুন কুপন যোগ করুন</h4>
        <label for="new-voucher-code">কুপন কোড (যেমন: EID20)</label>
        <input type="text" id="new-voucher-code" placeholder="EID20">
        <label for="new-voucher-type">ডিসকাউন্টের ধরন</label>
        <select id="new-voucher-type"><option value="percentage">শতাংশ (%)</option><option value="fixed">নির্দিষ্ট টাকা (৳)</option></select>
        <label for="new-voucher-value">ডিসকাউন্টের পরিমাণ</label>
        <input type="number" id="new-voucher-value" placeholder="যেমন: 10 বা 200">
        <label for="new-voucher-desc">বিবরণ</label>
        <input type="text" id="new-voucher-desc" placeholder="১০% ফ্ল্যাট ডিসকাউন্ট পান!">
        <button type="button" id="save-voucher-btn" class="save-btn">কুপন সেভ করুন</button>
        <div id="voucher-list-container" style="margin-top:15px;"></div>`;
    adminPanel.appendChild(promo);

    const cat = document.createElement("div");
    cat.id = "admin-tab-cat_manage";
    cat.className = "admin-tab-content admin-form";
    cat.style.display = "none";
    cat.innerHTML = `
        <h4>📂 সাব-ক্যাটাগরি সেটআপ</h4>
        <label for="select-main-cat-for-sub">মূল ক্যাটাগরি</label>
        <select id="select-main-cat-for-sub">${MAIN_CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}</select>
        <label for="new-subcat-name">নতুন সাব-ক্যাটাগরির নাম</label>
        <input type="text" id="new-subcat-name" placeholder="সাব-ক্যাটাগরির নাম লিখুন">
        <button type="button" id="add-subcat-btn" class="save-btn">সাব-ক্যাটাগরি যোগ করুন</button>
        <div id="category-tree-container" style="margin-top:15px;"></div>`;
    adminPanel.appendChild(cat);

    $("save-voucher-btn").addEventListener("click", async () => {
        const code = $("new-voucher-code").value.trim().toUpperCase();
        const type = $("new-voucher-type").value;
        const value = Number($("new-voucher-value").value);
        const description = $("new-voucher-desc").value.trim();
        if (!code || !value || value <= 0) { showToast("⚠ সঠিক কুপন কোড এবং পরিমাণ দিন।"); return; }
        voucherData = voucherData.filter((v) => String(v.code).toUpperCase() !== code);
        voucherData.push({ code, type, value, description: description || `${value}${type === "percentage" ? "%" : " টাকা"} ডিসকাউন্ট!` });
        ["new-voucher-code", "new-voucher-value", "new-voucher-desc"].forEach((id) => { $(id).value = ""; });
        renderVoucherList();
        if (await fbPut("vouchers", voucherData)) showToast("✅ কুপন সেভ হয়েছে!");
        else showToast("⚠ Firebase-এ সেভ হয়নি।");
    });

    $("add-subcat-btn").addEventListener("click", async () => {
        const main = $("select-main-cat-for-sub").value;
        const sub = $("new-subcat-name").value.trim();
        if (!sub) { showToast("⚠ সাব-ক্যাটাগরির নাম লিখুন।"); return; }
        if (!SUB_CATEGORIES[main]) SUB_CATEGORIES[main] = [];
        if (!SUB_CATEGORIES[main].includes(sub)) SUB_CATEGORIES[main].push(sub);
        $("new-subcat-name").value = "";
        renderCategoryTree();
        renderCategories();
        if (await fbPut("subCategories", SUB_CATEGORIES)) showToast("✅ সাব-ক্যাটাগরি যুক্ত হয়েছে!");
        else showToast("⚠ Firebase-এ সেভ হয়নি।");
    });

    $("voucher-list-container").addEventListener("click", async (ev) => {
        const b = ev.target.closest("[data-del-voucher]");
        if (!b) return;
        voucherData.splice(Number(b.dataset.delVoucher), 1);
        renderVoucherList();
        await fbPut("vouchers", voucherData);
    });
    $("category-tree-container").addEventListener("click", async (ev) => {
        const b = ev.target.closest("[data-del-sub]");
        if (!b) return;
        const [main, sub] = b.dataset.delSub.split("||");
        SUB_CATEGORIES[main] = (SUB_CATEGORIES[main] || []).filter((x) => x !== sub);
        if (!SUB_CATEGORIES[main].length) delete SUB_CATEGORIES[main];
        renderCategoryTree();
        renderCategories();
        await fbPut("subCategories", SUB_CATEGORIES);
    });
}

function renderVoucherList() {
    const c = $("voucher-list-container");
    if (!c) return;
    c.innerHTML = voucherData.map((v, i) => `
        <div class="admin-prod-item">
            <div><strong>${esc(v.code)}</strong> — ${esc(v.description)}</div>
            <button type="button" class="delete-btn" data-del-voucher="${i}">মুছুন</button>
        </div>`).join("");
}

function renderCategoryTree() {
    const c = $("category-tree-container");
    if (!c) return;
    c.innerHTML = MAIN_CATEGORIES.map((cat) => {
        const subs = SUB_CATEGORIES[cat] || [];
        return `<div style="padding:8px; border-bottom:1px solid #e2e8f0;"><strong>${esc(cat)}</strong>
            <div class="small-note" style="margin-top:4px;">${subs.length ? subs.map((s) => `${esc(s)} <a href="#" data-del-sub="${esc(cat)}||${esc(s)}" onclick="return false;" style="color:#dc2626;">[মুছুন]</a>`).join(" · ") : "কোনো সাব-ক্যাটাগরি নেই"}</div></div>`;
    }).join("");
}

// =========================================================================
// ১২. ডেটা লোড ও ইভেন্ট বাইন্ডিং
// =========================================================================
async function loadInitialData() {
    // কাস্টমারের জন্য শুধু পাবলিক অংশ লোড (অর্ডার/পাসওয়ার্ড নয়)
    try {
        const [settings, products, vouchers, subs] = await Promise.all([
            fbGet("settings"), fbGet("products"), fbGet("vouchers"), fbGet("subCategories")
        ]);
        if (settings) storeSettings = { ...storeSettings, ...settings };
        if (products) {
            const list = toList(products).map((p) => ({ ...p, images: toList(p.images) }));
            if (list.length) productData = list;
        }
        if (vouchers) { const v = toList(vouchers); if (v.length) voucherData = v; }
        if (subs) SUB_CATEGORIES = { ...SUB_CATEGORIES, ...subs };
        Object.keys(SUB_CATEGORIES).forEach((k) => { SUB_CATEGORIES[k] = toList(SUB_CATEGORIES[k]); });
    } catch (e) {
        console.warn("Using local default data:", e);
    }
    try { adminOrders = JSON.parse(localStorage.getItem("trusted_shop_orders") || "[]"); } catch (e) { adminOrders = []; }
    applySettings();
    updateCartUI();
}

function init() {
    ensureSearchAndSubBars();

    // ক্লিক ইভেন্ট ডেলিগেশন
    $("category-tabs-container").addEventListener("click", (e) => {
        const b = e.target.closest("[data-cat]");
        if (b) selectCategory(b.dataset.cat);
    });
    document.querySelector(".sub-category-tabs").addEventListener("click", (e) => {
        const b = e.target.closest("[data-sub]");
        if (b) selectSubCategory(b.dataset.sub);
    });
    $("product-container").addEventListener("click", (e) => {
        const add = e.target.closest("[data-add]");
        if (add) { addToCart(Number(add.dataset.add)); return; }
        const open = e.target.closest("[data-open]");
        if (open) openProductModal(Number(open.dataset.open));
    });
    $("cart-items-list").addEventListener("click", (e) => {
        const b = e.target.closest("[data-qty]");
        if (b) updateCartQty(Number(b.dataset.id), Number(b.dataset.qty));
    });
    $("admin-orders-container").addEventListener("click", (e) => {
        const b = e.target.closest("[data-act]");
        if (!b) return;
        if (b.dataset.act === "print-voucher") printSingleVoucher(b.dataset.id);
        if (b.dataset.act === "del-order") deleteOrder(b.dataset.id);
    });
    $("admin-product-list").addEventListener("click", (e) => {
        const b = e.target.closest("[data-act]");
        if (!b) return;
        if (b.dataset.act === "edit-prod") editProduct(Number(b.dataset.id));
        if (b.dataset.act === "del-prod") deleteProduct(Number(b.dataset.id));
    });
    $("image-preview-strip").addEventListener("click", (e) => {
        const b = e.target.closest("[data-rm-img]");
        if (b) { uploadedImagesTemp.splice(Number(b.dataset.rmImg), 1); renderImagePreview(); }
    });
    $("details-modal").addEventListener("click", (e) => { if (e.target.id === "details-modal") closeModal(); });

    // সার্চ
    const searchInput = $("product-search-input");
    const clearBtn = document.querySelector(".clear-search-btn");
    searchInput.addEventListener("input", (e) => {
        searchQuery = e.target.value.trim();
        clearBtn.style.display = searchQuery ? "flex" : "none";
        renderProducts();
    });
    clearBtn.addEventListener("click", () => {
        searchInput.value = ""; searchQuery = ""; clearBtn.style.display = "none"; renderProducts();
    });

    // কুপন, ডেলিভারি, পেমেন্ট, অর্ডার
    $("apply-promo-btn").addEventListener("click", applyPromoCode);
    $("order-form").addEventListener("submit", handleOrderSubmit);
    setupAutoFocus();
    handleDeliveryChange();

    // অ্যাডমিন লগইন
    $("secret-admin-btn").addEventListener("click", handleAdminLogin);
    $("login-submit-btn").addEventListener("click", submitLogin);
    $("login-cancel-btn").addEventListener("click", closeLoginModal);
    $("login-password").addEventListener("keydown", (e) => { if (e.key === "Enter") submitLogin(); });
    $("float-pass-badge").addEventListener("click", () => {
        $("login-password").value = $("float-pass-text").textContent;
        $("login-password").focus();
    });

    // অ্যাডমিন ফর্মসমূহ
    $("store-settings-form").addEventListener("submit", handleStoreSettingsSubmit);
    $("catalog-settings-form").addEventListener("submit", handleCatalogSettingsSubmit);
    $("password-change-form").addEventListener("submit", handlePasswordChange);
    $("product-manage-form").addEventListener("submit", handleProductSubmit);
    $("order-date-filter").addEventListener("change", renderAdminOrders);
    $("prod-images-input").addEventListener("change", async (e) => {
        for (const f of e.target.files) {
            try { uploadedImagesTemp.push(await fileToDataURL(f, 800, "image/jpeg", 0.72)); } catch (err) { showToast("⚠ একটি ছবি পড়া যায়নি।"); }
        }
        e.target.value = "";
        renderImagePreview();
    });

    setupSubCategoryDropdown();
    initExtraAdminOptions();
    loadInitialData();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();

// HTML-এর onclick অ্যাট্রিবিউটের জন্য গ্লোবাল এক্সপোর্ট
Object.assign(window, {
    toggleCartPanel, closeModal, logoutAdmin, switchAdminTab, handlePaymentChange, handleDeliveryChange,
    printAllSummary, printAllVouchers, resetProductForm, setOrderDateToday, clearOrderDate, refreshOrders
});
