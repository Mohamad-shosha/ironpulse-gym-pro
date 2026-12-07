// Real ISO/IEC 16388 Code 39 Scannable Barcode Generator + 80mm Thermal Receipts + PVC ID Cards + InBody Sheets

const CODE39_MAP: Record<string, string> = {
  '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn',
  '4': 'nnnwwnnnw', '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw',
  '8': 'wnnwnnwnn', '9': 'nnwwnnwnn', 'A': 'wnnnnwnnw', 'B': 'nnwnnwnnw',
  'C': 'wnwnnwnnn', 'D': 'nnnnwwnnw', 'E': 'wnnnwwnnn', 'F': 'nnwnwwnnn',
  'G': 'nnnnnwwnw', 'H': 'wnnnnwwnn', 'I': 'nnwnnwwnn', 'J': 'nnnnwwwnn',
  'K': 'wnnnnnnww', 'L': 'nnwnnnnww', 'M': 'wnwnnnnwn', 'N': 'nnnnwnnww',
  'O': 'wnnnwnnwn', 'P': 'nnwnwnnwn', 'Q': 'nnnnnnwww', 'R': 'wnnnnnwwn',
  'S': 'nnwnnnwwn', 'T': 'nnnnwnwwn', 'U': 'wwnnnnnnw', 'V': 'nwwnnnnnw',
  'W': 'wwwnnnnnn', 'X': 'nwnnwnnnw', 'Y': 'wwnnwnnnn', 'Z': 'nwwnwnnnn',
  '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', '$': 'nwnwnwnnn',
  '/': 'nwnwnnnwn', '+': 'nwnnnwnwn', '%': 'nnnwnwnwn', '*': 'nwnnwnwnn',
};

/**
 * Generates a 100% genuine, standard Code 39 SVG barcode readable by ANY USB/Bluetooth laser or optical scanner.
 */
export function generateBarcodeSvgString(code: string): string {
  const sanitized = String(code || '1001')
    .toUpperCase()
    .replace(/[^0-9A-Z\-. $/+%]/g, '');
  const fullText = `*${sanitized}*`;

  const narrow = 2;
  const wide = 5;
  const gap = 2;
  const quietZone = 16;

  let x = quietZone;
  let rects = '';

  for (let i = 0; i < fullText.length; i++) {
    const pattern = CODE39_MAP[fullText[i]];
    if (!pattern) continue;
    for (let j = 0; j < pattern.length; j++) {
      const w = pattern[j] === 'w' ? wide : narrow;
      // Even indices are black bars, odd indices are white spaces
      if (j % 2 === 0) {
        rects += `<rect x="${x}" y="6" width="${w}" height="52" fill="#000000" />`;
      }
      x += w;
    }
    x += gap; // inter-character white space
  }

  const totalWidth = x + quietZone;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalWidth} 78" style="width:100%;max-width:270px;height:68px;background:#ffffff;border-radius:6px;display:block;margin:0 auto;">
    <rect x="0" y="0" width="${totalWidth}" height="78" fill="#ffffff" />
    ${rects}
    <text x="${totalWidth / 2}" y="72" text-anchor="middle" font-family="monospace" font-size="13" font-weight="700" fill="#000000">${sanitized}</text>
  </svg>`;
}

function openPrintWindow(title: string, html: string, pageCss = '') {
  const w = window.open('', '_blank', 'width=460,height=720');
  if (!w) {
    alert('يرجى السماح بالنوافذ المنبثقة للطباعة (Allow Popups)');
    return;
  }
  w.document.write(`<!DOCTYPE html>
  <html dir="rtl" lang="ar">
  <head>
    <meta charset="UTF-8" />
    <title>${title}</title>
    <style>
      * { box-sizing: border-box; margin: 0; padding: 0; }
      body { font-family: 'Cairo', 'Segoe UI', Tahoma, Arial, sans-serif; background: #fff; color: #000; padding: 12px; }
      ${pageCss}
      @media print {
        .no-print { display: none !important; }
        body { padding: 0; margin: 0; }
      }
    </style>
  </head>
  <body>
    ${html}
    <div class="no-print" style="margin-top:16px;text-align:center;display:flex;gap:8px;justify-content:center;">
      <button onclick="window.print()" style="background:#10b981;color:#fff;border:none;padding:10px 24px;border-radius:8px;font-weight:700;cursor:pointer;font-family:inherit;font-size:14px;">🖨️ طباعة الآن / Print</button>
      <button onclick="window.close()" style="background:#e2e8f0;color:#0f172a;border:none;padding:10px 18px;border-radius:8px;font-weight:700;cursor:pointer;font-family:inherit;font-size:14px;">إغلاق</button>
    </div>
  </body>
  </html>`);
  w.document.close();
  w.focus();
}

export function printThermalReceipt(opts: {
  gymName: string;
  gymPhone: string;
  gymAddress: string;
  footer: string;
  currency: string;
  title: string;
  receiptNo: string;
  customerName: string;
  paymentMethod: string;
  handledBy: string;
  items: { label: string; qty?: number; price: number }[];
  discount?: number;
  total: number;
  extraNotes?: string;
}) {
  const rows = opts.items
    .map(
      (i) => `<tr>
      <td style="padding:5px 0;border-bottom:1px dashed #94a3b8;font-size:12px;">${i.label}</td>
      <td style="padding:5px 4px;border-bottom:1px dashed #94a3b8;text-align:center;font-size:12px;">${i.qty ?? 1}</td>
      <td style="padding:5px 0;border-bottom:1px dashed #94a3b8;text-align:left;font-weight:700;font-size:12px;">${i.price} ${opts.currency}</td>
    </tr>`
    )
    .join('');

  const html = `
    <div style="width:76mm;max-width:100%;margin:0 auto;padding:6px;">
      <div style="text-align:center;border-bottom:2px solid #000;padding-bottom:8px;margin-bottom:8px;">
        <h2 style="font-size:16px;font-weight:800;">${opts.gymName}</h2>
        <p style="font-size:11px;">${opts.gymAddress}</p>
        <p style="font-size:11px;">${opts.gymPhone}</p>
      </div>
      <div style="text-align:center;border:1px solid #000;padding:4px;border-radius:4px;margin-bottom:8px;font-weight:700;font-size:12px;">
        ${opts.title}
      </div>
      <div style="font-size:11px;line-height:1.65;margin-bottom:8px;">
        <div><strong>رقم الإيصال:</strong> ${opts.receiptNo}</div>
        <div><strong>التاريخ:</strong> ${new Date().toLocaleString('ar-EG')}</div>
        <div><strong>العميل:</strong> ${opts.customerName}</div>
        <div><strong>طريقة الدفع:</strong> ${opts.paymentMethod}</div>
        <div><strong>الكاشير:</strong> ${opts.handledBy}</div>
      </div>
      <table style="width:100%;border-collapse:collapse;margin-bottom:8px;">
        <thead>
          <tr style="border-bottom:1px solid #000;font-size:11px;">
            <th style="text-align:right;padding-bottom:4px;">البيان</th>
            <th style="text-align:center;padding-bottom:4px;">الكمية</th>
            <th style="text-align:left;padding-bottom:4px;">المبلغ</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      ${opts.discount ? `<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;"><span>الخصم:</span><span>- ${opts.discount} ${opts.currency}</span></div>` : ''}
      <div style="display:flex;justify-content:space-between;font-size:15px;font-weight:800;border-top:2px solid #000;padding-top:6px;margin-top:6px;">
        <span>الإجمالي المدفوع:</span>
        <span>${opts.total} ${opts.currency}</span>
      </div>
      ${opts.extraNotes ? `<p style="font-size:11px;margin-top:6px;font-weight:600;">${opts.extraNotes}</p>` : ''}
      <p style="text-align:center;font-size:10px;margin-top:12px;border-top:1px dashed #000;padding-top:6px;">
        ${opts.footer}
      </p>
    </div>
  `;
  openPrintWindow(`Receipt ${opts.receiptNo}`, html, '@page { size: 80mm auto; margin: 2mm; }');
}

export function printMemberIdCard(opts: {
  gymName: string;
  gymPhone: string;
  member: {
    member_code: string;
    full_name: string;
    phone: string;
    plan_name: string;
    start_date: string;
    end_date: string;
  };
}) {
  const barcodeSvg = generateBarcodeSvgString(opts.member.member_code);
  const html = `
    <div style="width:86mm;margin:12px auto;border-radius:12px;overflow:hidden;background:#0f172a;color:#fff;padding:14px;border:2px solid #10b981;-webkit-print-color-adjust:exact;print-color-adjust:exact;">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.18);padding-bottom:8px;margin-bottom:10px;">
        <div>
          <div style="font-size:14px;font-weight:800;color:#10b981;">${opts.gymName}</div>
          <div style="font-size:9px;color:#94a3b8;">MEMBER ACCESS CARD</div>
        </div>
        <div style="font-size:12px;font-weight:800;background:#10b981;color:#052e16;padding:2px 9px;border-radius:99px;">
          #${opts.member.member_code}
        </div>
      </div>
      <div style="margin-bottom:10px;">
        <div style="font-size:16px;font-weight:800;margin-bottom:3px;">${opts.member.full_name}</div>
        <div style="font-size:11px;color:#cbd5e1;">الباقة: ${opts.member.plan_name}</div>
        <div style="display:flex;justify-content:space-between;font-size:10px;color:#94a3b8;margin-top:4px;">
          <span>البداية: ${opts.member.start_date}</span>
          <span>الانتهاء: ${opts.member.end_date}</span>
        </div>
      </div>
      <div style="text-align:center;margin-top:8px;background:#fff;padding:4px;border-radius:6px;">
        ${barcodeSvg}
      </div>
      <div style="text-align:center;font-size:9px;color:#94a3b8;margin-top:6px;">
        ${opts.gymPhone} • الكارت شخصي ويمسح عند الدخول
      </div>
    </div>
  `;
  openPrintWindow(`Member Card #${opts.member.member_code}`, html);
}

export function printNutritionSheet(opts: {
  gymName: string;
  record: any;
}) {
  const r = opts.record;
  const html = `
    <div style="max-width:680px;margin:0 auto;border:2px solid #0f172a;border-radius:12px;padding:20px;">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #10b981;padding-bottom:12px;margin-bottom:14px;">
        <div>
          <h1 style="font-size:20px;font-weight:800;color:#059669;">${opts.gymName}</h1>
          <p style="font-size:12px;color:#475569;">تقرير قياسات InBody والنظام الغذائي الشخصي</p>
        </div>
        <div style="text-align:left;font-size:12px;">
          <div><strong>التاريخ:</strong> ${r.record_date}</div>
          <div><strong>العضو:</strong> ${r.member_name} (#${r.member_code})</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px;">
        <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:8px;border-radius:8px;text-align:center;">
          <div style="font-size:11px;color:#64748b;">الوزن</div>
          <div style="font-size:16px;font-weight:800;">${r.weight_kg} kg</div>
        </div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:8px;border-radius:8px;text-align:center;">
          <div style="font-size:11px;color:#64748b;">نسبة الدهون</div>
          <div style="font-size:16px;font-weight:800;">${r.body_fat_pct}%</div>
        </div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:8px;border-radius:8px;text-align:center;">
          <div style="font-size:11px;color:#64748b;">الكتلة العضلية</div>
          <div style="font-size:16px;font-weight:800;">${r.muscle_mass_kg} kg</div>
        </div>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;padding:8px;border-radius:8px;text-align:center;">
          <div style="font-size:11px;color:#64748b;">BMI</div>
          <div style="font-size:16px;font-weight:800;">${r.bmi}</div>
        </div>
      </div>
      <h3 style="font-size:14px;background:#0f172a;color:#fff;padding:6px 12px;border-radius:6px;margin-bottom:10px;-webkit-print-color-adjust:exact;print-color-adjust:exact;">
        البرنامج الغذائي: ${r.diet_type || 'نظام متوازن'}
      </h3>
      <div style="font-size:13px;line-height:2;">
        ${r.breakfast ? `<div><strong>الإفطار:</strong> ${r.breakfast}</div>` : ''}
        ${r.snack_1 ? `<div><strong>سناك 1:</strong> ${r.snack_1}</div>` : ''}
        ${r.lunch ? `<div><strong>الغداء:</strong> ${r.lunch}</div>` : ''}
        ${r.pre_workout ? `<div><strong>قبل التمرين:</strong> ${r.pre_workout}</div>` : ''}
        ${r.post_workout ? `<div><strong>بعد التمرين:</strong> ${r.post_workout}</div>` : ''}
        ${r.dinner ? `<div><strong>العشاء:</strong> ${r.dinner}</div>` : ''}
        ${r.before_sleep ? `<div><strong>قبل النوم:</strong> ${r.before_sleep}</div>` : ''}
        ${r.forbidden_foods ? `<div style="color:#dc2626;"><strong>الممنوعات:</strong> ${r.forbidden_foods}</div>` : ''}
        ${r.notes ? `<div style="margin-top:8px;padding:8px;background:#f0fdf4;border-radius:6px;"><strong>ملاحظات الكابتن:</strong> ${r.notes}</div>` : ''}
      </div>
    </div>
  `;
  openPrintWindow(`Nutrition Plan - ${r.member_name}`, html);
}
