import { get, run, saveDatabaseSync, syncMemberStatuses } from './database.js';

/**
 * Robust streaming-style MySQL INSERT VALUES tuple parser.
 * Handles multi-row INSERTs, escaped quotes (\' or ''), commas/parens inside strings, and NULLs.
 */
function parseInsertTuplesForTable(sqlText, tableName) {
  const rows = [];
  const headerRegex = new RegExp(
    `INSERT\\s+INTO\\s+\`?${tableName}\`?(?:\\s*\\([^)]*\\))?\\s*VALUES\\s*`,
    'gi'
  );

  let match;
  while ((match = headerRegex.exec(sqlText)) !== null) {
    let i = match.index + match[0].length;
    const len = sqlText.length;

    while (i < len) {
      // Skip whitespace and commas between tuples
      while (i < len && (sqlText[i] === ' ' || sqlText[i] === '\t' || sqlText[i] === '\r' || sqlText[i] === '\n' || sqlText[i] === ',')) {
        i++;
      }
      if (i >= len || sqlText[i] === ';') break;
      if (sqlText[i] !== '(') break;
      i++; // consume '('

      const tuple = [];
      while (i < len) {
        while (i < len && (sqlText[i] === ' ' || sqlText[i] === '\t' || sqlText[i] === '\r' || sqlText[i] === '\n')) {
          i++;
        }
        if (i >= len) break;

        if (sqlText[i] === "'") {
          // Quoted string
          i++;
          let val = '';
          while (i < len) {
            const ch = sqlText[i];
            if (ch === '\\' && i + 1 < len) {
              const next = sqlText[i + 1];
              if (next === 'n') val += '\n';
              else if (next === 'r') val += '\r';
              else if (next === 't') val += '\t';
              else val += next;
              i += 2;
            } else if (ch === "'" && sqlText[i + 1] === "'") {
              val += "'";
              i += 2;
            } else if (ch === "'") {
              i++;
              break;
            } else {
              val += ch;
              i++;
            }
          }
          tuple.push(val);
        } else if (sqlText[i] === ')') {
          i++;
          break;
        } else {
          // Unquoted literal (number, NULL, hex blob)
          let start = i;
          while (i < len && sqlText[i] !== ',' && sqlText[i] !== ')') {
            i++;
          }
          const raw = sqlText.slice(start, i).trim();
          if (/^null$/i.test(raw)) tuple.push(null);
          else if (/^-?\d+(\.\d+)?$/.test(raw)) tuple.push(Number(raw));
          else tuple.push(raw);
        }

        // Skip whitespace before ',' or ')'
        while (i < len && (sqlText[i] === ' ' || sqlText[i] === '\t' || sqlText[i] === '\r' || sqlText[i] === '\n')) {
          i++;
        }
        if (sqlText[i] === ',') {
          i++;
        } else if (sqlText[i] === ')') {
          i++;
          break;
        }
      }

      if (tuple.length > 0) rows.push(tuple);
    }
  }

  return rows;
}

/**
 * Convert DD/MM/YYYY (or YYYY-MM-DD) to ISO YYYY-MM-DD
 */
function parseLegacyDate(str) {
  if (!str) return '';
  const s = String(str).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})/);
  if (!m) return '';
  let day = Number(m[1]);
  let month = Number(m[2]);
  let year = Number(m[3]);
  if (year < 100) year += 2000;
  if (month > 12 && day <= 12) {
    const tmp = day;
    day = month;
    month = tmp;
  }
  if (month < 1 || month > 12 || day < 1 || day > 31) return '';
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function addDaysIso(isoDate, days) {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setUTCDate(d.getUTCDate() + (Number(days) || 30));
  return d.toISOString().slice(0, 10);
}

function toNum(v, fallback = 0) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Imports a legacy MySQL `gym.sql` dump into IronPulse's SQLite database.
 * When `replaceExisting` is true, clears current operational tables first (keeping Admin users & branding settings).
 */
export function importLegacyGymSql(sqlText, { replaceExisting = true } = {}) {
  if (!sqlText || typeof sqlText !== 'string') {
    throw new Error('Empty SQL file');
  }

  const kinds = parseInsertTuplesForTable(sqlText, 'kind');
  const employees = parseInsertTuplesForTable(sqlText, 'employee');
  const coaches = parseInsertTuplesForTable(sqlText, 'coah');
  const players = parseInsertTuplesForTable(sqlText, 'player');
  const ptRows = parseInsertTuplesForTable(sqlText, 'pt');
  const onlyTimeRows = parseInsertTuplesForTable(sqlText, 'only_time');
  const gymMoneyRows = parseInsertTuplesForTable(sqlText, 'gym_money');
  const visaRows = parseInsertTuplesForTable(sqlText, 'visa');
  const moneyGoRows = parseInsertTuplesForTable(sqlText, 'money_go');
  const attendRows = parseInsertTuplesForTable(sqlText, 'player_attend');
  const inviteRows = parseInsertTuplesForTable(sqlText, 'invetaion');
  const classRows = parseInsertTuplesForTable(sqlText, 'class');
  const itemRows = parseInsertTuplesForTable(sqlText, 'item');
  const machineRows = parseInsertTuplesForTable(sqlText, 'machine');

  if (players.length === 0 && kinds.length === 0 && employees.length === 0 && gymMoneyRows.length === 0) {
    throw new Error('لم يتم العثور على جداول السيستم القديم (player / kind / employee) داخل الملف');
  }

  if (replaceExisting) {
    const clearTables = [
      'attendance', 'member_freezes', 'member_payments', 'invitations', 'inbody_records',
      'pt_packages', 'class_enrollments', 'classes', 'day_passes', 'pos_sale_items',
      'pos_sales', 'products', 'staff_attendance', 'staff_transactions', 'staff',
      'members', 'transactions', 'shifts', 'equipment', 'plans',
    ];
    for (const tbl of clearTables) {
      run(`DELETE FROM ${tbl}`);
    }
  }

  const counts = {
    plans: 0,
    staff: 0,
    members: 0,
    ptPackages: 0,
    dayPasses: 0,
    transactions: 0,
    attendance: 0,
    invitations: 0,
    classes: 0,
    products: 0,
    equipment: 0,
  };

  // 1. Plans (`kind`: Name, Number, Money, Day, main, invetation, inbody, steam)
  const planMap = new Map();
  const palette = ['#10B981', '#06B6D4', '#F59E0B', '#8B5CF6', '#EC4899', '#F43F5E'];
  kinds.forEach((r, idx) => {
    const name = String(r[0] || '').trim();
    if (!name) return;
    const sessions = toNum(r[1], 0);
    const price = toNum(r[2], 0);
    const days = toNum(r[3], 30) || 30;
    const category = String(r[4] || 'Gym').trim() || 'Gym';
    const inv = toNum(r[5], 0);
    const inb = toNum(r[6], 0);
    const stm = toNum(r[7], 0);
    const color = palette[idx % palette.length];
    const res = run(
      `INSERT INTO plans (name, name_en, category, duration_days, sessions_limit, price, invitations_count, inbody_count, steam_count, freeze_days_allowed, color)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 7, ?)`,
      [name, name, category, days, sessions, price, inv, inb, stm, color]
    );
    planMap.set(name, { id: res.lastInsertRowid, days, sessions, price });
    counts.plans++;
  });

  // 2. Staff (`employee`: Name, Age, Phone, Kind, Salary, Bar, User, Pass, Hours, Pt)
  const staffMap = new Map();
  let staffIdx = 1;
  for (const r of employees) {
    const name = String(r[0] || '').trim();
    if (!name || staffMap.has(name)) continue;
    const age = toNum(r[1], 25);
    const phone = String(r[2] || '').trim();
    const roleTitle = String(r[3] || 'Staff').trim();
    const salary = toNum(r[4], 0);
    const rawBar = String(r[5] || staffIdx).trim();
    const barcode = `STF-${rawBar || staffIdx}`;
    const hours = toNum(r[8], 8) || 8;
    const ptPct = toNum(r[9], 0);
    const isCoach = /مدرب|كابتن|coach|trainer/i.test(roleTitle) || ptPct > 0 ? 1 : 0;
    try {
      const res = run(
        `INSERT INTO staff (barcode, full_name, role_title, is_coach, phone, age, base_salary, pt_commission_pct, shift_hours)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [barcode, name, roleTitle, isCoach, phone, age, salary, ptPct || (isCoach ? 30 : 0), hours]
      );
      staffMap.set(name, { id: res.lastInsertRowid, ptPct: ptPct || 30 });
      counts.staff++;
      staffIdx++;
    } catch {
      // skip duplicate barcode
    }
  }

  for (const r of coaches) {
    const name = String(r[0] || '').trim();
    if (!name || staffMap.has(name)) continue;
    const age = toNum(r[1], 25);
    const salary = toNum(r[3], 0);
    const phone = String(r[10] || '').trim();
    const barcode = `STF-C${r[11] || staffIdx}`;
    try {
      const res = run(
        `INSERT INTO staff (barcode, full_name, role_title, is_coach, phone, age, base_salary, pt_commission_pct, shift_hours)
         VALUES (?, ?, 'مدرب', 1, ?, ?, ?, 35, 8)`,
        [barcode, name, phone, age, salary]
      );
      staffMap.set(name, { id: res.lastInsertRowid, ptPct: 35 });
      counts.staff++;
      staffIdx++;
    } catch {
      // skip duplicate
    }
  }

  // 3. Members (`player`: 34 columns)
  const memberByCode = new Map();
  const memberByName = new Map();
  const usedCodes = new Set();

  players.forEach((r, idx) => {
    const fullName = String(r[0] || '').trim();
    if (!fullName) return;

    let code = String(r[23] || '').trim();
    if (!code || usedCodes.has(code)) {
      code = `IMP-${1000 + idx}`;
    }
    usedCodes.add(code);

    const address = String(r[2] || '').trim();
    const phone = String(r[3] || '').trim();
    const job = String(r[4] || '').trim() === '0' ? '' : String(r[4] || '').trim();
    const rawGender = String(r[5] || '').trim();
    const gender = /انث|أنث|سيد|بن|female/i.test(rawGender) ? 'female' : 'male';
    const noDays = toNum(r[6], 30) || 30;
    const startDate = parseLegacyDate(r[30]) || parseLegacyDate(r[7]) || parseLegacyDate(r[17]) || parseLegacyDate(r[25]);
    const endDate = startDate ? addDaysIso(startDate, noDays) : '';
    const sessionsTotal = toNum(r[9], 0);
    const sessionsUsed = toNum(r[10], 0);
    const planName = String(r[12] || 'اشتراك جيم').trim();
    const planInfo = planMap.get(planName);
    const totalFee = toNum(r[13], 0);
    const stopFlag = toNum(r[15], 0);
    const email = String(r[18] || '').trim() === '0' ? '' : String(r[18] || '').trim();
    const invitesLeft = toNum(r[19], 0);
    const notes = String(r[22] || '').trim();
    const createdBy = String(r[27] || 'Legacy Import').trim();
    const paidAmount = toNum(r[28], totalFee);
    const balanceDue = Math.max(0, toNum(r[29], 0));
    const rawStatus = String(r[31] || '').trim();
    const inbodyLeft = toNum(r[32], 0);
    const steamLeft = toNum(r[33], 0);

    let status = 'expired';
    if (stopFlag > 0 || /ايقاف|تجميد|stop|freeze/i.test(rawStatus)) {
      status = 'frozen';
    } else if (/^نشط$|active/i.test(rawStatus)) {
      status = 'active';
    }

    try {
      const res = run(
        `INSERT INTO members (
          member_code, full_name, phone, email, gender, address, job,
          plan_id, plan_name, start_date, end_date, sessions_total, sessions_used,
          invitations_remaining, inbody_remaining, steam_remaining,
          total_fee, paid_amount, balance_due, status, notes, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          code, fullName, phone, email, gender, address, job,
          planInfo?.id || null, planName, startDate, endDate, sessionsTotal, sessionsUsed,
          invitesLeft, inbodyLeft, steamLeft,
          totalFee, paidAmount, balanceDue, status, notes, createdBy,
        ]
      );
      memberByCode.set(code, res.lastInsertRowid);
      memberByName.set(fullName, res.lastInsertRowid);
      counts.members++;
    } catch {
      // skip invalid row
    }
  });

  // 4. Personal Training (`pt`: Name, ID, Coah, Number, Money, paid)
  for (const r of ptRows) {
    const mName = String(r[0] || '').trim();
    const mCode = String(r[1] || '').trim();
    const cName = String(r[2] || '').trim();
    const sessionsLeftOrTotal = Math.max(1, toNum(r[3], 12));
    const totalFee = toNum(r[4], 0);
    const paid = toNum(r[5], totalFee);

    const memberId = memberByCode.get(mCode) || memberByName.get(mName);
    let coach = staffMap.get(cName);
    if (!coach && cName) {
      const res = run(
        `INSERT INTO staff (barcode, full_name, role_title, is_coach, pt_commission_pct) VALUES (?, ?, 'مدرب', 1, 30)`,
        [`STF-PT${counts.staff + 1}`, cName]
      );
      coach = { id: res.lastInsertRowid, ptPct: 30 };
      staffMap.set(cName, coach);
      counts.staff++;
    }
    if (memberId && coach) {
      const commission = Number(((totalFee * (coach.ptPct || 30)) / 100).toFixed(2));
      run(
        `INSERT INTO pt_packages (member_id, coach_id, sessions_total, sessions_used, total_fee, paid_amount, coach_commission, status)
         VALUES (?, ?, ?, 0, ?, ?, ?, 'active')`,
        [memberId, coach.id, sessionsLeftOrTotal, totalFee, paid, commission]
      );
      counts.ptPackages++;
    }
  }

  // 5. Day Passes (`only_time`: Name, kind, Phone, Price, Sum, Total, Date, Number, Coah_Name)
  for (const r of onlyTimeRows) {
    const guestName = String(r[0] || '').trim();
    if (!guestName) continue;
    const service = String(r[1] || 'تمرينة فردية').trim();
    const phone = String(r[2] || '').trim();
    const unitPrice = toNum(r[3], 0);
    const qty = Math.max(1, toNum(r[4], 1));
    const total = toNum(r[5], unitPrice * qty);
    const dateIso = parseLegacyDate(r[6]) || new Date().toISOString().slice(0, 10);
    const handledBy = String(r[8] || 'Legacy').trim();
    run(
      `INSERT INTO day_passes (guest_name, phone, service_type, quantity, unit_price, total_price, payment_method, handled_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'cash', ?, ?)`,
      [guestName, phone, service, qty, unitPrice, total, handledBy, `${dateIso} 12:00:00`]
    );
    counts.dayPasses++;
  }

  // 6. Financial Ledger (`gym_money`, `visa`, `money_go`)
  const recentIncome = gymMoneyRows.slice(-1500);
  for (const r of recentIncome) {
    const amt = toNum(r[1], 0);
    if (amt <= 0) continue;
    const label = String(r[0] || '').trim();
    const desc = String(r[6] || label || 'إيراد جيم').trim();
    const dateIso = parseLegacyDate(r[2]) || new Date().toISOString().slice(0, 10);
    const cat = /برايفت|pt|شخصي/i.test(desc) ? 'pt' : /تذكر|فردي/i.test(desc) ? 'day_pass' : 'subscription';
    run(
      `INSERT INTO transactions (tx_type, category, description, amount, payment_method, handled_by, created_at)
       VALUES ('income', ?, ?, ?, 'cash', 'Legacy Import', ?)`,
      [cat, desc.slice(0, 220), amt, `${dateIso} 12:00:00`]
    );
    counts.transactions++;
  }

  for (const r of visaRows) {
    const amt = toNum(r[1], 0);
    if (amt <= 0) continue;
    const desc = String(r[6] || r[0] || 'إيراد فيزا').trim();
    const dateIso = parseLegacyDate(r[2]) || new Date().toISOString().slice(0, 10);
    run(
      `INSERT INTO transactions (tx_type, category, description, amount, payment_method, handled_by, created_at)
       VALUES ('income', 'subscription', ?, ?, 'visa', 'Legacy Import', ?)`,
      [desc.slice(0, 220), amt, `${dateIso} 12:00:00`]
    );
    counts.transactions++;
  }

  const recentExpenses = moneyGoRows.slice(-800);
  for (const r of recentExpenses) {
    const amt = toNum(r[1], 0);
    if (amt <= 0) continue;
    const desc = String(r[0] || 'مصروف').trim();
    const dateIso = parseLegacyDate(r[2]) || new Date().toISOString().slice(0, 10);
    const txType = /ارجاع|مرتجع|refund/i.test(desc) ? 'refund' : 'expense';
    run(
      `INSERT INTO transactions (tx_type, category, description, amount, payment_method, handled_by, created_at)
       VALUES (?, 'other', ?, ?, 'cash', 'Legacy Import', ?)`,
      [txType, desc.slice(0, 220), amt, `${dateIso} 12:00:00`]
    );
    counts.transactions++;
  }

  // 7. Recent Attendance (`player_attend`: Name, ID, Come, Date, Kind) — latest 1,500 records for fast performance
  const recentAttend = attendRows.slice(-1500);
  for (const r of recentAttend) {
    const mName = String(r[0] || '').trim();
    const mCode = String(r[1] || '').trim();
    const dateIso = parseLegacyDate(r[3]) || new Date().toISOString().slice(0, 10);
    const memberId = memberByCode.get(mCode) || memberByName.get(mName) || null;
    if (!mName) continue;
    run(
      `INSERT INTO attendance (member_id, member_code, member_name, checkin_type, status, note, checked_in_by, created_at)
       VALUES (?, ?, ?, 'gym', 'allowed', ?, 'Legacy Import', ?)`,
      [memberId, mCode || '0', mName, String(r[4] || ''), `${dateIso} 14:00:00`]
    );
    counts.attendance++;
  }

  // 8. Guest Invitations (`invetaion`: name_player, name_person, phone_person, place_person, date_of_invetaion)
  for (const r of inviteRows) {
    const mName = String(r[0] || '').trim();
    const guestName = String(r[1] || '').trim();
    const memberId = memberByName.get(mName);
    if (!memberId || !guestName) continue;
    const visitDate = parseLegacyDate(r[4]) || new Date().toISOString().slice(0, 10);
    run(
      `INSERT INTO invitations (member_id, guest_name, guest_phone, guest_notes, visit_date) VALUES (?, ?, ?, ?, ?)`,
      [memberId, guestName, String(r[2] || '').trim(), String(r[3] || '').trim(), visitDate]
    );
    counts.invitations++;
  }

  // 9. Optional tables: classes, products (`item`), equipment (`machine`)
  for (const r of classRows) {
    const name = String(r[0] || '').trim();
    if (!name) continue;
    run('INSERT INTO classes (name, price, sessions_count) VALUES (?, ?, ?)', [name, toNum(r[1], 0), Math.max(1, toNum(r[2], 12))]);
    counts.classes++;
  }

  itemRows.forEach((r, idx) => {
    const name = String(r[0] || '').trim();
    if (!name) return;
    const barcode = String(r[4] || `88${100 + idx}`).trim();
    try {
      run(
        'INSERT INTO products (barcode, name, category, buy_price, sell_price, stock) VALUES (?, ?, ?, ?, ?, ?)',
        [barcode, name, 'Supplements', toNum(r[2], 0), toNum(r[3], 0), toNum(r[1], 0)]
      );
      counts.products++;
    } catch {
      // skip duplicate barcode
    }
  });

  for (const r of machineRows) {
    const name = String(r[0] || '').trim();
    if (!name) continue;
    run('INSERT INTO equipment (name, quantity, unit_value) VALUES (?, ?, ?)', [name, Math.max(1, toNum(r[1], 1)), toNum(r[2], 0)]);
    counts.equipment++;
  }

  run("INSERT OR REPLACE INTO settings (key, value) VALUES ('app_initialized', '1')");
  syncMemberStatuses();
  saveDatabaseSync();

  return counts;
}
