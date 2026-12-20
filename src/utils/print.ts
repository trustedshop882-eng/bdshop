import qrcode from 'qrcode-generator';
import { Order, StoreSettings } from '../types';
import { escHtml, resolveSiteUrl, summarizeSoldItems } from './helpers';

function generateQrSvg(data: string, sizePx = 74): string {
  try {
    const qr = qrcode(0, 'M');
    qr.addData(data || 'https://trustedshop.com');
    qr.make();
    const rawSvg = qr.createSvgTag({ scalable: true, margin: 1 });
    return rawSvg.replace(
      '<svg ',
      `<svg width="${sizePx}" height="${sizePx}" style="width:${sizePx}px;height:${sizePx}px;display:block;" `
    );
  } catch {
    return `<div style="width:${sizePx}px;height:${sizePx}px;display:flex;align-items:center;justify-content:center;font-size:9px;font-weight:800;border:1px solid #0B1E38;color:#0B1E38;">QR</div>`;
  }
}

const C128 =
  '212222,222122,222221,121223,121322,131222,122213,122312,132212,221213,221312,231212,112232,122132,122231,113222,123122,123221,223211,221132,221231,213212,223112,312131,311222,321122,321221,312212,322112,322211,212123,212321,232121,111323,131123,131321,112313,132113,132311,211313,231113,231311,112133,112331,132131,113123,113321,133121,313121,211331,231131,213113,213311,213131,311123,311321,331121,312113,312311,332111,314111,221411,431111,111224,111422,121124,121421,141122,141221,112214,112412,122114,122411,142112,142211,241211,221114,413111,241112,134111,111242,121142,121241,114212,124112,124211,411212,421112,421211,212141,214121,412121,111143,111341,131141,114113,114311,411113,411311,113141,114131,311141,411131,211412,211214,211232,2331112'.split(
    ','
  );

export function code128SVG(text: string): string {
  const codes: number[] = [104];
  for (const ch of String(text)) {
    const v = ch.charCodeAt(0) - 32;
    codes.push(v >= 0 && v < 95 ? v : 0);
  }
  let sum = codes[0];
  for (let i = 1; i < codes.length; i++) sum += codes[i] * i;
  codes.push(sum % 103, 106);

  let x = 10;
  let rects = '';
  codes.forEach((c) => {
    const pat = C128[c];
    for (let i = 0; i < pat.length; i++) {
      const w = Number(pat[i]);
      if (i % 2 === 0) {
        rects += `<rect x="${x}" y="0" width="${w}" height="60" fill="#000"/>`;
      }
      x += w;
    }
  });
  const width = x + 10;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 60" preserveAspectRatio="none" shape-rendering="crispEdges">${rects}</svg>`;
}

type PrintMode = 'default' | 'thermal4x6' | 'sheet4a4' | 'sheet4legal';

function triggerPrint(html: string, mode: PrintMode = 'default'): void {
  let pa = document.getElementById('print-area');
  if (!pa) {
    pa = document.createElement('div');
    pa.id = 'print-area';
    document.body.appendChild(pa);
  }
  const styleId = 'dynamic-page-print-style';
  let pageStyle = document.getElementById(styleId) as HTMLStyleElement | null;
  document.body.classList.remove('printing-thermal-4x6', 'printing-sheet-4in1');

  const pageCss =
    mode === 'thermal4x6'
      ? '@page { size: 4in 6in; margin: 0; }'
      : mode === 'sheet4a4'
        ? '@page { size: A4 portrait; margin: 6mm; }'
        : mode === 'sheet4legal'
          ? '@page { size: Legal portrait; margin: 6mm; }'
          : '';

  if (mode === 'thermal4x6') {
    document.body.classList.add('printing-thermal-4x6');
  } else if (mode === 'sheet4a4' || mode === 'sheet4legal') {
    document.body.classList.add('printing-sheet-4in1');
  }

  if (pageCss) {
    if (!pageStyle) {
      pageStyle = document.createElement('style');
      pageStyle.id = styleId;
      document.head.appendChild(pageStyle);
    }
    pageStyle.textContent = pageCss;
  } else if (pageStyle) {
    pageStyle.remove();
  }

  pa.innerHTML = html;
  const done = () => {
    if (pa) pa.innerHTML = '';
    document.body.classList.remove('printing-thermal-4x6', 'printing-sheet-4in1');
    const st = document.getElementById(styleId);
    if (st) st.remove();
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  setTimeout(() => window.print(), 200);
}

export function buildThermalLabel4x6HTML(o: Order, s: StoreSettings): string {
  const shopName = (s.shopName || 'Trusted Shop').trim() || 'Trusted Shop';
  const barcodeValue = (o.pathaoConsignmentId || o.orderId || '').trim();
  const isCOD = o.paymentMethod === 'COD';
  const cleanSender = o.senderNumber && o.senderNumber.trim() !== '-' ? o.senderNumber.trim() : '';
  const cleanTrx = o.trxId && o.trxId.trim() !== '-' ? o.trxId.trim() : '';
  const paymentLabel = isCOD
    ? 'Cash on Delivery (COD)'
    : [
        escHtml(o.paymentMethod),
        cleanSender ? `Sender: ${escHtml(cleanSender)}` : '',
        cleanTrx ? `TrxID: ${escHtml(cleanTrx)}` : '',
      ]
        .filter(Boolean)
        .join(' · ');
  const codAmount = Math.max(0, Math.round(Number(o.total) || 0));
  const dateText = o.date || (o.timestamp ? new Date(o.timestamp).toLocaleDateString('en-GB') : '');
  const returnAddress = 'Trusted Shop, Oxygen, Chattogram';

  const items = Array.isArray(o.items) ? o.items : [];
  const itemRows = items
    .map((item) => {
      const titleText = item.variantSummary
        ? `${escHtml(item.title)} (${escHtml(item.variantSummary)})`
        : escHtml(item.title);
      const qty = Math.max(1, Number(item.qty) || 1);
      const lineTotal = (Number(item.price) || 0) * qty;
      return `<tr>
        <td class="tl-item-name">${titleText}</td>
        <td class="tl-c">${qty}</td>
        <td class="tl-r">৳${escHtml(lineTotal)}</td>
      </tr>`;
    })
    .join('');

  return `
    <div class="thermal-label-4x6">
      <div class="tl-inner">
        <div class="tl-header">
          <div class="tl-brand">
            ${s.shopLogo ? `<img src="${escHtml(s.shopLogo)}" alt="" class="tl-logo">` : ''}
            <div>
              <div class="tl-shop">${escHtml(shopName)}</div>
              <div class="tl-sub">4" × 6" Dispatch Label</div>
            </div>
          </div>
          <div class="tl-date">
            <div class="tl-date-lbl">Order Date</div>
            <div class="tl-date-val">${escHtml(dateText)}</div>
          </div>
        </div>

        <div class="tl-barcode-box">
          ${code128SVG(barcodeValue)}
          <div class="tl-barcode-text">${escHtml(barcodeValue)}${
            o.pathaoConsignmentId && o.orderId
              ? `<span class="tl-oid-sub">Order: ${escHtml(o.orderId)}</span>`
              : ''
          }</div>
        </div>

        <div class="tl-customer-box">
          <div class="tl-section-lbl">DELIVER TO</div>
          <div class="tl-cust-name">${escHtml(o.customerName)}</div>
          <div class="tl-cust-phone">${escHtml(o.phone)}</div>
          <div class="tl-cust-addr">${escHtml(o.address)}</div>
          ${
            o.deliveryLabel || o.deliveryMethod
              ? `<div class="tl-zone">Zone: <strong>${escHtml(o.deliveryLabel || o.deliveryMethod || '')}</strong></div>`
              : ''
          }
        </div>

        <div class="tl-items-wrap">
          <table class="tl-table">
            <thead>
              <tr>
                <th>Item</th>
                <th class="tl-c">Qty</th>
                <th class="tl-r">Total</th>
              </tr>
            </thead>
            <tbody>${itemRows}</tbody>
          </table>
        </div>

        <div class="tl-cod-box">
          <div class="tl-cod-left">
            <div class="tl-pay-lbl">PAYMENT METHOD</div>
            <div class="tl-pay-val">${paymentLabel}</div>
            <div class="tl-mini-totals">Sub: ৳${escHtml(o.subtotal)} · Del: ৳${escHtml(o.deliveryCharge)}${
              Number(o.discount) > 0 ? ` · Disc: -৳${escHtml(o.discount)}` : ''
            }</div>
          </div>
          <div class="tl-cod-right">
            <div class="tl-cod-lbl">${isCOD ? 'COD PAYABLE' : 'TOTAL BILL'}</div>
            <div class="tl-cod-amt">৳ ${escHtml(codAmount)}</div>
          </div>
        </div>

        <div class="tl-footer">
          <div class="tl-ret-title">Return Address:</div>
          <div class="tl-ret-addr">${escHtml(returnAddress)}</div>
          ${s.waNumber ? `<div class="tl-ret-phone">Hotline / WhatsApp: ${escHtml(s.waNumber)}</div>` : ''}
        </div>
      </div>
    </div>`;
}

export function printSingleThermalLabel(order: Order, settings: StoreSettings): void {
  triggerPrint(buildThermalLabel4x6HTML(order, settings), 'thermal4x6');
}

export function printBatchThermalLabels(orders: Order[], settings: StoreSettings): void {
  const sorted = [...orders].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  triggerPrint(sorted.map((o) => buildThermalLabel4x6HTML(o, settings)).join(''), 'thermal4x6');
}

export function printBatch4In1Sheet(
  orders: Order[],
  settings: StoreSettings,
  paper: 'a4' | 'legal' = 'a4'
): void {
  const sorted = [...orders].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  const pages: string[] = [];
  for (let i = 0; i < sorted.length; i += 4) {
    const chunk = sorted.slice(i, i + 4);
    const cells = chunk
      .map((o) => `<div class="sheet-4in1-cell">${buildThermalLabel4x6HTML(o, settings)}</div>`)
      .join('');
    const fillers = Array.from({ length: Math.max(0, 4 - chunk.length) })
      .map(() => `<div class="sheet-4in1-cell sheet-4in1-empty"></div>`)
      .join('');
    pages.push(`<div class="sheet-4in1-page">${cells}${fillers}</div>`);
  }
  triggerPrint(pages.join(''), paper === 'legal' ? 'sheet4legal' : 'sheet4a4');
}

export function buildVoucherHTML(o: Order, s: StoreSettings): string {
  const rows = (o.items || [])
    .map((i, idx) => {
      const displayTitle = i.variantSummary
        ? `${escHtml(i.title)} <small style="color:#475569;">(${escHtml(i.variantSummary)})</small>`
        : escHtml(i.title);
      return `<tr><td>${idx + 1}</td><td>${displayTitle}</td><td class="r">${i.price}</td><td class="r">${i.qty}</td><td class="r">${
        i.price * i.qty
      }</td></tr>`;
    })
    .join('');

  const cleanSenderV = o.senderNumber && o.senderNumber.trim() !== '-' ? o.senderNumber.trim() : '';
  const cleanTrxV = o.trxId && o.trxId.trim() !== '-' ? o.trxId.trim() : '';
  const pay =
    o.paymentMethod === 'COD'
      ? 'Cash on Delivery (COD)'
      : [
          escHtml(o.paymentMethod),
          cleanSenderV ? `Sender: ${escHtml(cleanSenderV)}` : '',
          cleanTrxV ? `TrxID: ${escHtml(cleanTrxV)}` : '',
        ]
          .filter(Boolean)
          .join(' • ');

  const totalWeightKg =
    typeof o.weightKg === 'number' && o.weightKg > 0
      ? o.weightKg
      : (o.items || []).reduce((sum, item) => sum + (Number(item.weightKg) || 0) * Math.max(1, Number(item.qty) || 1), 0);
  const weightLabel = totalWeightKg > 0 ? `${totalWeightKg.toFixed(2)} kg` : '';
  const siteUrl = resolveSiteUrl(s) || 'https://trustedshop.com';
  const qrSvg = generateQrSvg(siteUrl, 74);

  return `
    <div class="voucher-page">
      <div style="text-align:center;font-size:16px;font-weight:900;letter-spacing:1px;color:#0B1E38;border-bottom:2px solid #0B1E38;padding-bottom:6px;margin-bottom:10px;">CUSTOMER ORDER &amp; INVOICE</div>
      <div class="v-head">
        <div class="v-brand">
          ${s.shopLogo ? `<img src="${escHtml(s.shopLogo)}" alt="">` : ''}
          <div>
            <h2>${escHtml(s.shopName)}</h2>
            <p>${escHtml(s.shopAddress || '')}</p>
            <p>WhatsApp: ${escHtml(s.waNumber)}</p>
          </div>
        </div>
        <div class="v-barcode">
          ${code128SVG(o.orderId)}
          <div>${escHtml(o.orderId)}</div>
        </div>
      </div>
      <hr class="v-hr">
      <div class="v-info">
        <div><strong>Order ID:</strong> ${escHtml(o.orderId)}</div>
        <div><strong>Date:</strong> ${escHtml(o.date || '')}</div>
        <div><strong>Customer:</strong> ${escHtml(o.customerName)}</div>
        <div><strong>Mobile:</strong> ${escHtml(o.phone)}</div>
        <div class="full"><strong>Address:</strong> ${escHtml(o.address)}</div>
        <div><strong>Payment:</strong> ${pay}</div>
        <div><strong>Delivery:</strong> ${escHtml(o.deliveryLabel || o.deliveryMethod || '')}</div>
        ${weightLabel ? `<div><strong>Total Weight:</strong> ${escHtml(weightLabel)}</div>` : ''}
      </div>
      <table class="v-table">
        <thead>
          <tr><th>#</th><th>Product</th><th class="r">Price</th><th class="r">Qty</th><th class="r">Total</th></tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div class="v-totals">
        <div><span>Subtotal:</span><span>৳ ${o.subtotal}</span></div>
        ${weightLabel ? `<div><span>Total Weight:</span><span>${escHtml(weightLabel)}</span></div>` : ''}
        <div><span>Discount${o.voucherCode ? ` (${escHtml(o.voucherCode)})` : ''}:</span><span>- ৳ ${o.discount}</span></div>
        <div><span>Delivery Charge:</span><span>৳ ${o.deliveryCharge}</span></div>
        <div class="g"><span>Grand Total:</span><span>৳ ${o.total}</span></div>
      </div>
      <div style="margin-top:16px;padding:12px 14px;border:2px dashed #0B1E38;border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:12px;background:#F8FAFC;">
        <div style="flex:1;">
          <div style="font-size:12px;font-weight:800;color:#0B1E38;margin-bottom:4px;">Thank You!</div>
          <div style="font-size:11px;line-height:1.45;color:#1E293B;">
            Thank you for shopping with Trusted Shop, Oxygen, Chattogram! Scan or visit our site to download our app and get a special discount on your next order.
          </div>
          <div style="font-size:10px;color:#475569;margin-top:4px;font-weight:700;">${escHtml(siteUrl)}</div>
        </div>
        <div style="flex-shrink:0;text-align:center;background:#fff;padding:4px;border:1px solid #cbd5e1;border-radius:6px;">
          ${qrSvg}
          <div style="font-size:8px;font-weight:800;color:#0B1E38;margin-top:2px;">SCAN APP</div>
        </div>
      </div>
      <div class="v-foot">Thank you for shopping with us! — ${escHtml(s.footerText || '')}</div>
    </div>`;
}

export function printSingleVoucher(order: Order, settings: StoreSettings): void {
  triggerPrint(buildVoucherHTML(order, settings));
}

export function printAllVouchers(orders: Order[], settings: StoreSettings): void {
  const sorted = [...orders].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  triggerPrint(sorted.map((o) => buildVoucherHTML(o, settings)).join(''));
}

export function printDailySummary(orders: Order[], dateFilter: string, settings: StoreSettings): void {
  const sorted = [...orders].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0));
  const total = sorted.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
  const soldSummary = summarizeSoldItems(sorted);

  const soldRows = soldSummary.items
    .map(
      (item, i) => `<tr>
        <td>${i + 1}</td>
        <td>${escHtml(item.title)}${
          item.variantSummary ? ` <small style="color:#475569;">(${escHtml(item.variantSummary)})</small>` : ''
        }</td>
        <td class="r">${item.qty} pcs</td>
        <td class="r">৳ ${item.totalAmount}</td>
      </tr>`
    )
    .join('');

  const rows = sorted
    .map((o, i) => {
      const t = o.timestamp
        ? new Date(o.timestamp).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
        : '';
      return `<tr>
        <td>${i + 1}</td>
        <td>${escHtml(o.orderId)}${t ? `<br>${escHtml(t)}` : ''}</td>
        <td>${escHtml(o.customerName)}<br>${escHtml(o.phone)}</td>
        <td>${escHtml(o.address)}</td>
        <td class="r">৳ ${o.total}</td>
      </tr>`;
    })
    .join('');

  triggerPrint(`
    <div class="summary-page">
      <div class="summary-top">
        ${settings.shopLogo ? `<img src="${escHtml(settings.shopLogo)}" alt="">` : ''}
        <div>
          <h2>${escHtml(settings.shopName)} — Daily Order Summary</h2>
          <div>${dateFilter ? `Date: ${escHtml(dateFilter)}` : 'All Dates'}</div>
        </div>
      </div>
      <div class="summary-stats">
        <span>Total Orders: ${sorted.length}</span>
        <span>Items Sold: ${soldSummary.totalQty} pcs</span>
        <span>Total Bill: ৳ ${total}</span>
      </div>
      ${
        soldSummary.items.length > 0
          ? `<h3 style="margin:12px 0 6px;font-size:13px;">Sold Items Summary</h3>
             <table class="summary-table" style="margin-bottom:14px;">
               <thead>
                 <tr><th>#</th><th>Product Name</th><th class="r">Quantity</th><th class="r">Total Amount</th></tr>
               </thead>
               <tbody>${soldRows}</tbody>
               <tfoot>
                 <tr><td colspan="2">Total Items Sold</td><td class="r">${soldSummary.totalQty} pcs</td><td class="r">৳ ${soldSummary.totalAmount}</td></tr>
               </tfoot>
             </table>`
          : ''
      }
      <h3 style="margin:12px 0 6px;font-size:13px;">Order List</h3>
      <table class="summary-table">
        <thead>
          <tr><th>SL</th><th>Order ID / Time</th><th>Name &amp; Mobile</th><th>Address</th><th class="r">Total Amount</th></tr>
        </thead>
        <tbody>${rows}</tbody>
        <tfoot>
          <tr><td colspan="4">Grand Total (${sorted.length} Orders)</td><td class="r">৳ ${total}</td></tr>
        </tfoot>
      </table>
    </div>`);
}
