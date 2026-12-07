import bcrypt from 'bcryptjs';
import { get, run, saveDatabaseSync } from './database.js';

function addDays(baseDate, days) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysAgoDatetime(daysAgo, hour = 14, min = 30) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, min, 0, 0);
  return d.toISOString().replace('T', ' ').slice(0, 19);
}

export function seedIfEmpty() {
  // 1. Always ensure default settings exist
  const defaultSettings = {
    gym_name: 'IronPulse Gym & Fitness',
    gym_name_ar: 'أيرون بالس جيم آند فيتنس',
    gym_tagline: 'Elite Athletic Performance Center',
    gym_phone: '01012345678',
    gym_address: 'Nasr City, Cairo, Egypt — مدينة نصر، القاهرة',
    currency: 'EGP',
    currency_ar: 'ج.م',
    receipt_footer: 'شكراً لاختياركم IronPulse Gym — نتمنى لكم تمريناً رائعاً!',
    whatsapp_country_code: '20',
    working_hours: '06:00 AM - 01:00 AM',
    logo_url: './assets/gym-logo.png',
    default_lang: 'ar',
  };

  for (const [key, value] of Object.entries(defaultSettings)) {
    const existing = get('SELECT key FROM settings WHERE key = ?', [key]);
    if (!existing) {
      run('INSERT INTO settings (key, value) VALUES (?, ?)', [key, value]);
    }
  }

  // 2. Always ensure default admin user exists
  const userCount = get('SELECT COUNT(*) as c FROM users')?.c || 0;
  if (userCount === 0) {
    const adminHash = bcrypt.hashSync('admin123', 10);
    const recepHash = bcrypt.hashSync('123456', 10);
    run(
      'INSERT INTO users (username, password_hash, full_name, role, phone) VALUES (?, ?, ?, ?, ?)',
      ['admin', adminHash, 'المدير العام (Admin)', 'admin', '01012345678']
    );
    run(
      'INSERT INTO users (username, password_hash, full_name, role, phone) VALUES (?, ?, ?, ?, ?)',
      ['reception', recepHash, 'أحمد طارق — الاستقبال', 'receptionist', '01122334455']
    );
    run(
      'INSERT INTO users (username, password_hash, full_name, role, phone) VALUES (?, ?, ?, ?, ?)',
      ['coach', recepHash, 'كابتن كريم محمود', 'coach', '01233445566']
    );
  }

  // 3. Seed realistic commercial demo data ONLY ONCE on very first launch
  const alreadyInitialized = get("SELECT value FROM settings WHERE key = 'app_initialized'")?.value;
  const planCount = get('SELECT COUNT(*) as c FROM plans')?.c || 0;
  if (alreadyInitialized === '1' || planCount > 0) {
    if (!alreadyInitialized) {
      run("INSERT OR REPLACE INTO settings (key, value) VALUES ('app_initialized', '1')");
    }
    return;
  }

  run("INSERT OR REPLACE INTO settings (key, value) VALUES ('app_initialized', '1')");
  console.log('[SEED] Populating realistic gym demo dataset...');

  const today = new Date();
  const todayStr = today.toISOString().slice(0, 10);

  // Plans
  const plansData = [
    ['اشتراك شهري — جيم كامل', 'Monthly All-Access', 'Gym', 30, 0, 750, 2, 1, 2, 7, '#10B981'],
    ['اشتراك 3 شهور — توفير', 'Quarterly Pro', 'Gym', 90, 0, 1950, 5, 3, 6, 15, '#06B6D4'],
    ['اشتراك 6 شهور — VIP', 'Semi-Annual VIP', 'VIP', 180, 0, 3600, 10, 6, 12, 30, '#F59E0B'],
    ['اشتراك سنوي — بلاتينيوم', 'Annual Platinum', 'VIP', 365, 0, 6500, 20, 12, 24, 60, '#8B5CF6'],
    ['باقة 12 تمرينة', '12 Sessions Pack', 'Flex', 45, 12, 550, 1, 1, 0, 0, '#EC4899'],
    ['باقة سيدات شهري', 'Ladies Monthly', 'Ladies', 30, 0, 650, 2, 1, 2, 7, '#F43F5E'],
  ];
  for (const p of plansData) {
    run(
      `INSERT INTO plans (name, name_en, category, duration_days, sessions_limit, price, invitations_count, inbody_count, steam_count, freeze_days_allowed, color)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      p
    );
  }

  // Staff & Coaches
  const staffData = [
    ['STF-101', 'كابتن كريم محمود', 'Head Coach', 1, '01009988771', 31, 8500, 45, 15000, 8],
    ['STF-102', 'كابتن سارة النجار', 'Fitness & Ladies Coach', 1, '01118877662', 27, 7000, 40, 12000, 8],
    ['STF-103', 'كابتن عمر الشريف', 'CrossFit & Boxing Coach', 1, '01227766553', 29, 7500, 40, 10000, 8],
    ['STF-104', 'أحمد طارق', 'Reception Lead', 0, '01095544332', 25, 5500, 0, 20000, 8],
    ['STF-105', 'منة الله حسن', 'Sales & Front Desk', 0, '01554433221', 24, 5000, 0, 25000, 8],
  ];
  for (const s of staffData) {
    run(
      `INSERT INTO staff (barcode, full_name, role_title, is_coach, phone, age, base_salary, pt_commission_pct, sales_target, shift_hours)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      s
    );
  }

  // Members (mix of active, expiring soon, frozen, expired, balance due)
  const membersData = [
    ['1001', 'محمد شوشة', '01015551001', 'male', 3, 'اشتراك 6 شهور — VIP', addDays(today, -35), addDays(today, 145), 0, 24, 8, 5, 10, 3600, 3600, 0, 'active', '', '', 1, 'Muscle Gain', 'سليم تماماً — لا يوجد إصابات'],
    ['1002', 'أحمد سامي عبد الله', '01025551002', 'male', 2, 'اشتراك 3 شهور — توفير', addDays(today, -20), addDays(today, 70), 0, 14, 4, 2, 5, 1950, 1500, 450, 'active', '', '', 1, 'Muscle Gain', ''],
    ['1003', 'ياسمين خالد علي', '01115551003', 'female', 6, 'باقة سيدات شهري', addDays(today, -26), addDays(today, 4), 0, 18, 1, 1, 2, 650, 650, 0, 'active', '', '', 2, 'Weight Loss', ''],
    ['1004', 'عمر حسام الدين', '01225551004', 'male', 4, 'اشتراك سنوي — بلاتينيوم', addDays(today, -60), addDays(today, 305), 0, 42, 18, 10, 20, 6500, 6500, 0, 'active', '', '', 3, 'Athletic Performance', ''],
    ['1005', 'مصطفى إبراهيم', '01095551005', 'male', 1, 'اشتراك شهري — جيم كامل', addDays(today, -28), addDays(today, 2), 0, 19, 2, 0, 1, 750, 750, 0, 'active', '', '', 1, 'Fitness', 'ألم خفيف في أسفل الظهر'],
    ['1006', 'ندى محمد فاروق', '01555551006', 'female', 2, 'اشتراك 3 شهور — توفير', addDays(today, -40), addDays(today, 55), 0, 21, 5, 2, 4, 1950, 1950, 0, 'frozen', addDays(today, -3), addDays(today, 7), 2, 'Weight Loss', 'سفر لمدة 10 أيام'],
    ['1007', 'كريم علاء محمود', '01065551007', 'male', 1, 'اشتراك شهري — جيم كامل', addDays(today, -42), addDays(today, -12), 0, 22, 0, 0, 0, 750, 750, 0, 'expired', '', '', 3, 'Muscle Gain', ''],
    ['1008', 'محمود عادل صبري', '01145551008', 'male', 5, 'باقة 12 تمرينة', addDays(today, -15), addDays(today, 30), 12, 7, 1, 1, 0, 550, 400, 150, 'active', '', '', 1, 'Fitness', ''],
    ['1009', 'مريم أشرف سعيد', '01285551009', 'female', 6, 'باقة سيدات شهري', addDays(today, -10), addDays(today, 20), 0, 6, 2, 1, 2, 650, 650, 0, 'active', '', '', 2, 'Toning', ''],
    ['1010', 'زياد وليد منصور', '01015551010', 'male', 2, 'اشتراك 3 شهور — توفير', addDays(today, -86), addDays(today, 4), 0, 54, 1, 0, 1, 1950, 1950, 0, 'active', '', '', 3, 'Strength', ''],
    ['1011', 'حسام حسن عبد الرحمن', '01005551011', 'male', 1, 'اشتراك شهري — جيم كامل', addDays(today, -5), addDays(today, 25), 0, 4, 2, 1, 2, 750, 500, 250, 'active', '', '', 1, 'Muscle Gain', 'متبقي قسط 250 ج.م'],
    ['1012', 'فرحة طارق يوسف', '01155551012', 'female', 3, 'اشتراك 6 شهور — VIP', addDays(today, -90), addDays(today, 90), 0, 48, 7, 4, 9, 3600, 3600, 0, 'active', '', '', 2, 'Fitness', ''],
  ];

  for (const m of membersData) {
    run(
      `INSERT INTO members (
        member_code, full_name, phone, gender, plan_id, plan_name, start_date, end_date,
        sessions_total, sessions_used, invitations_remaining, inbody_remaining, steam_remaining,
        total_fee, paid_amount, balance_due, status, freeze_start, freeze_end, coach_id,
        fitness_goal, health_notes, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'admin')`,
      m
    );
  }

  // Group Classes
  const classesData = [
    ['CrossFit Extreme', 3, 'السبت، الإثنين، الأربعاء', '20:00', 18, 12, 950, '#F59E0B'],
    ['Zumba & Cardio Ladies', 2, 'الأحد، الثلاثاء، الخميس', '18:00', 22, 12, 700, '#EC4899'],
    ['Boxing & Conditioning', 3, 'السبت، الإثنين، الأربعاء', '21:30', 16, 12, 900, '#EF4444'],
    ['Core & Mobility Flow', 1, 'الأحد، الثلاثاء', '19:30', 20, 8, 600, '#06B6D4'],
  ];
  for (const c of classesData) {
    run(
      'INSERT INTO classes (name, coach_id, schedule_days, schedule_time, capacity, sessions_count, price, color) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      c
    );
  }

  // Class Enrollments
  run('INSERT INTO class_enrollments (class_id, member_id, member_name, member_code, sessions_total, sessions_used, total_fee, paid_amount) VALUES (1, 1, ?, ?, 12, 4, 950, 950)', ['محمد شوشة', '1001']);
  run('INSERT INTO class_enrollments (class_id, member_id, member_name, member_code, sessions_total, sessions_used, total_fee, paid_amount) VALUES (2, 3, ?, ?, 12, 7, 700, 700)', ['ياسمين خالد علي', '1003']);
  run('INSERT INTO class_enrollments (class_id, member_id, member_name, member_code, sessions_total, sessions_used, total_fee, paid_amount) VALUES (3, 4, ?, ?, 12, 5, 900, 900)', ['عمر حسام الدين', '1004']);
  run('INSERT INTO class_enrollments (class_id, member_id, member_name, member_code, sessions_total, sessions_used, total_fee, paid_amount) VALUES (2, 9, ?, ?, 12, 3, 700, 700)', ['مريم أشرف سعيد', '1009']);

  // Personal Training (PT) Packages
  run(
    `INSERT INTO pt_packages (member_id, coach_id, sessions_total, sessions_used, total_fee, paid_amount, coach_commission, start_date, end_date, notes)
     VALUES (1, 1, 12, 5, 3000, 3000, 1350, ?, ?, 'تضخيم عضلي وتصحيح أداء')`,
    [addDays(today, -18), addDays(today, 42)]
  );
  run(
    `INSERT INTO pt_packages (member_id, coach_id, sessions_total, sessions_used, total_fee, paid_amount, coach_commission, start_date, end_date, notes)
     VALUES (3, 2, 16, 9, 3600, 3600, 1440, ?, ?, 'تخسيس وشد قوام')`,
    [addDays(today, -25), addDays(today, 35)]
  );
  run(
    `INSERT INTO pt_packages (member_id, coach_id, sessions_total, sessions_used, total_fee, paid_amount, coach_commission, start_date, end_date, notes)
     VALUES (4, 3, 12, 3, 2800, 2000, 1120, ?, ?, 'قوة بدنية وملاكمة')`,
    [addDays(today, -10), addDays(today, 50)]
  );

  // InBody & Nutrition Records
  run(
    `INSERT INTO inbody_records (member_id, record_date, weight_kg, height_cm, bmi, body_fat_pct, muscle_mass_kg, water_pct, chest_cm, waist_cm, hips_cm, arms_cm, thighs_cm, diet_type, breakfast, snack_1, lunch, pre_workout, post_workout, dinner, forbidden_foods, notes, created_by)
     VALUES (1, ?, 84.5, 179, 26.4, 16.2, 41.8, 59.5, 106, 84, 98, 39, 59, 'تضخيم صافي (Lean Bulk)', '4 بيضات + 80 جم شوفان + موزة', 'حفنة لوز + زبادي يوناني', '250 جم صدور فراخ + 200 جم أرز بسمتي + سلطة', 'قهوة سادة + 3 تمرات', 'سكوب واي بروتين + بطاطا مشوية', '200 جم جبنة قريش + تونة دايت + خضار', 'السكر الأبيض، المقليات، المشروبات الغازية', 'استجابة ممتازة وزيادة 1.4 كجم عضل خلال شهر', 'كابتن كريم محمود')`,
    [addDays(today, -30)]
  );
  run(
    `INSERT INTO inbody_records (member_id, record_date, weight_kg, height_cm, bmi, body_fat_pct, muscle_mass_kg, water_pct, chest_cm, waist_cm, hips_cm, arms_cm, thighs_cm, diet_type, breakfast, snack_1, lunch, pre_workout, post_workout, dinner, forbidden_foods, notes, created_by)
     VALUES (1, ?, 85.2, 179, 26.6, 14.8, 43.1, 61.0, 108, 82, 98, 40.2, 60, 'تضخيم صافي (Lean Bulk)', '5 بيضات + 100 جم شوفان + توت', 'مكسرات نيئة + تفاحة', '280 جم لحم صافي أو فراخ + 250 جم أرز + خضار سوتيه', 'قهوة إسبريسو + موزة', 'سكوب واي بروتين أيزوليت + 5 جم كرياتين', '200 جم سمك مشوي + سلطة خضراء', 'السكريات المصنعة والفاست فود', 'تطور مذهل: نزول الدهون 1.4% وصعود الكتلة العضلية!', 'كابتن كريم محمود')`,
    [todayStr]
  );
  run(
    `INSERT INTO inbody_records (member_id, record_date, weight_kg, height_cm, bmi, body_fat_pct, muscle_mass_kg, water_pct, chest_cm, waist_cm, hips_cm, arms_cm, thighs_cm, diet_type, breakfast, snack_1, lunch, pre_workout, post_workout, dinner, forbidden_foods, notes, created_by)
     VALUES (3, ?, 69.0, 165, 25.3, 28.4, 24.5, 52.0, 92, 78, 101, 29, 55, 'تخسيس وحرق دهون (Fat Loss)', '2 بيضة مسلوقة + توست أسمر + خيار', 'زبادي لايت + بذور شيا', '180 جم فراخ مشوية + 5 ملاعق أرز + سلطة كبيرة', 'قهوة خضراء + تفاحة خضراء', 'زبادي يوناني + فراولة', 'سلطة تونة بدون زيت', 'المعجنات، الحلويات، العصائر المحلاة', 'الالتزام بشرب 3 لتر ماء يومياً', 'كابتن سارة النجار')`,
    [addDays(today, -5)]
  );

  // Store & Cafe POS Products
  const productsData = [
    ['88001', 'Whey Protein Isolate — Scoop', 'Supplements', 45, 75, 48, 10, addDays(today, 240)],
    ['88002', 'Creatine Monohydrate 300g', 'Supplements', 650, 950, 12, 4, addDays(today, 300)],
    ['88003', 'Pre-Workout C4 Shot', 'Supplements', 35, 65, 32, 8, addDays(today, 180)],
    ['88004', 'Protein Bar Chocolate 25g', 'Snacks', 42, 70, 26, 8, addDays(today, 120)],
    ['88005', 'Mineral Water 600ml', 'Drinks', 5, 12, 95, 20, addDays(today, 365)],
    ['88006', 'Red Bull Sugar-Free', 'Drinks', 38, 60, 24, 6, addDays(today, 200)],
    ['88007', 'Iced Americano Espresso', 'Drinks', 18, 45, 50, 10, addDays(today, 90)],
    ['88008', 'Lifting Straps Pro Pair', 'Accessories', 120, 250, 9, 3, ''],
    ['88009', 'Gym Shaker Bottle 700ml', 'Accessories', 85, 180, 3, 5, ''],
    ['88010', 'BCAA Amino Energy Drink', 'Drinks', 32, 55, 18, 6, addDays(today, 150)],
  ];
  for (const pr of productsData) {
    run(
      'INSERT INTO products (barcode, name, category, buy_price, sell_price, stock, min_stock, expiry_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      pr
    );
  }

  // Gym Equipment
  const equipmentData = [
    ['Technogym Run Excite Treadmill', 'Cardio', 6, 85000, 'excellent', addDays(today, -15), addDays(today, 75), 'صيانة دورية مكتملة'],
    ['Hammer Strength Iso-Lateral Chest Press', 'Strength', 2, 52000, 'excellent', addDays(today, -30), addDays(today, 60), ''],
    ['Life Fitness Dual Adjustable Pulley Cable', 'Strength', 3, 68000, 'good', addDays(today, -45), addDays(today, 15), 'فحص الوايرات قريباً'],
    ['Concept2 RowErg Rowing Machine', 'Cardio', 3, 42000, 'excellent', addDays(today, -20), addDays(today, 70), ''],
    ['Olympic Power Squat Racks', 'Free Weights', 4, 34000, 'excellent', addDays(today, -60), addDays(today, 120), ''],
    ['Elliptical Cross Trainer Pro', 'Cardio', 4, 48000, 'needs_service', addDays(today, -95), addDays(today, -5), 'جهاز رقم 3 يحتاج تغيير سير'],
    ['InBody 270 Body Composition Analyzer', 'Diagnostics', 1, 195000, 'excellent', addDays(today, -10), addDays(today, 170), 'معايرة دقيقة'],
  ];
  for (const eq of equipmentData) {
    run(
      'INSERT INTO equipment (name, category, quantity, unit_value, condition, last_service_date, next_service_date, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      eq
    );
  }

  // Open an Active Shift for Today
  run(
    `INSERT INTO shifts (opened_by, opened_at, opening_cash, cash_in, visa_in, wallet_in, expenses_out, refunds_out, expected_cash, status, notes)
     VALUES ('أحمد طارق — الاستقبال', ?, 1000, 3250, 1950, 750, 320, 0, 3930, 'open', 'شيفت صباحي / مسائي نشط')`,
    [daysAgoDatetime(0, 8, 0)]
  );

  // Historical Transactions across last 14 days for awesome Dashboard Revenue Charts
  const historicalTx = [
    [13, 'income', 'subscription', 'اشتراك 3 شهور — عضو جديد', 1950, 'cash'],
    [12, 'income', 'subscription', 'تجديد شهري + باقة VIP', 4350, 'visa'],
    [11, 'income', 'pt', 'باقة تدريب شخصي 12 حصة', 3000, 'cash'],
    [11, 'expense', 'utilities', 'فاتورة كهرباء ومياه', 1850, 'cash'],
    [10, 'income', 'pos', 'مبيعات مكملات وكافيه', 1420, 'cash'],
    [9, 'income', 'subscription', 'اشتراك سنوي بلاتينيوم — عمر حسام', 6500, 'visa'],
    [8, 'income', 'class', 'اشتراكات كلاس CrossFit و Zumba', 2550, 'instapay'],
    [7, 'income', 'subscription', 'تجديد 4 اشتراكات شهرية', 3000, 'cash'],
    [6, 'expense', 'maintenance', 'صيانة وتزييت أجهزة الكارديو', 950, 'cash'],
    [6, 'income', 'pt', 'باقة PT 16 حصة — ياسمين خالد', 3600, 'visa'],
    [5, 'income', 'subscription', 'اشتراك 6 شهور VIP — محمد شوشة', 3600, 'instapay'],
    [4, 'income', 'pos', 'مبيعات بروتين ومشروبات', 1680, 'cash'],
    [3, 'income', 'subscription', 'اشتراكات جديدة + تذاكر يومية', 2850, 'cash'],
    [2, 'income', 'pt', 'دفعة PT — عمر حسام الدين', 2000, 'vodafone_cash'],
    [1, 'income', 'subscription', 'تجديد اشتراكات + كلاس ملاكمة', 4100, 'visa'],
    [1, 'expense', 'supplies', 'مستلزمات نظافة وتعقيم الجيم', 650, 'cash'],
    [0, 'income', 'subscription', 'اشتراك شهري — حسام حسن (دفعة)', 500, 'cash'],
    [0, 'income', 'subscription', 'تجديد 3 شهور — أحمد سامي', 1950, 'visa'],
    [0, 'income', 'subscription', 'اشتراك شهري — مصطفى إبراهيم', 750, 'instapay'],
    [0, 'income', 'pos', 'مبيعات كافيه ومكملات اليوم', 1850, 'cash'],
    [0, 'income', 'day_pass', 'تذاكر دخول يوم واحد (6 زوار)', 900, 'cash'],
    [0, 'expense', 'supplies', 'مياه ومشروبات للكافيه', 320, 'cash'],
  ];

  for (const [dAgo, type, cat, desc, amt, method] of historicalTx) {
    run(
      `INSERT INTO transactions (tx_type, category, description, amount, payment_method, handled_by, shift_id, created_at)
       VALUES (?, ?, ?, ?, ?, 'أحمد طارق', ?, ?)`,
      [type, cat, desc, amt, method, dAgo === 0 ? 1 : null, daysAgoDatetime(dAgo, 13, 15)]
    );
  }

  // Attendance logs across the last 7 days + today
  const attendanceSeed = [
    [0, 1, '1001', 'محمد شوشة', 'gym', 'allowed', 'دخول طبيعي'],
    [0, 2, '1002', 'أحمد سامي عبد الله', 'gym', 'allowed', 'متبقي 450 ج.م قسط'],
    [0, 3, '1003', 'ياسمين خالد علي', 'class', 'warning', 'ينتهي خلال 4 أيام'],
    [0, 4, '1004', 'عمر حسام الدين', 'pt', 'allowed', 'حصة تدريب شخصي'],
    [0, 8, '1008', 'محمود عادل صبري', 'gym', 'allowed', 'متبقي 5 تمرينات'],
    [0, 9, '1009', 'مريم أشرف سعيد', 'gym', 'allowed', 'دخول طبيعي'],
    [0, 12, '1012', 'فرحة طارق يوسف', 'gym', 'allowed', 'عضو VIP'],
    [1, 1, '1001', 'محمد شوشة', 'gym', 'allowed', ''],
    [1, 4, '1004', 'عمر حسام الدين', 'gym', 'allowed', ''],
    [1, 5, '1005', 'مصطفى إبراهيم', 'gym', 'warning', 'ينتهي قريباً'],
    [1, 10, '1010', 'زياد وليد منصور', 'gym', 'allowed', ''],
    [2, 2, '1002', 'أحمد سامي عبد الله', 'gym', 'allowed', ''],
    [2, 3, '1003', 'ياسمين خالد علي', 'gym', 'allowed', ''],
    [2, 12, '1012', 'فرحة طارق يوسف', 'gym', 'allowed', ''],
    [3, 1, '1001', 'محمد شوشة', 'gym', 'allowed', ''],
    [3, 4, '1004', 'عمر حسام الدين', 'gym', 'allowed', ''],
    [4, 8, '1008', 'محمود عادل صبري', 'gym', 'allowed', ''],
    [5, 9, '1009', 'مريم أشرف سعيد', 'gym', 'allowed', ''],
    [6, 1, '1001', 'محمد شوشة', 'gym', 'allowed', ''],
  ];
  for (const [dAgo, mid, code, name, kind, status, note] of attendanceSeed) {
    run(
      `INSERT INTO attendance (member_id, member_code, member_name, checkin_type, status, note, checked_in_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'أحمد طارق', ?)`,
      [mid, code, name, kind, status, note, daysAgoDatetime(dAgo, 10 + (mid % 9), (mid * 7) % 55)]
    );
  }

  // Day Passes today
  run(
    `INSERT INTO day_passes (guest_name, phone, service_type, quantity, unit_price, total_price, payment_method, handled_by, shift_id)
     VALUES ('طارق منصور', '01098765432', 'تذكرة دخول يوم واحد — جيم', 1, 150, 150, 'cash', 'أحمد طارق', 1)`
  );
  run(
    `INSERT INTO day_passes (guest_name, phone, service_type, quantity, unit_price, total_price, payment_method, handled_by, shift_id)
     VALUES ('سلمى أيمن', '01123459876', 'جلسة InBody وتحليل جسم', 1, 120, 120, 'instapay', 'أحمد طارق', 1)`
  );

  // Staff Attendance today
  run("INSERT INTO staff_attendance (staff_id, work_date, check_in) VALUES (1, ?, '09:00')", [todayStr]);
  run("INSERT INTO staff_attendance (staff_id, work_date, check_in) VALUES (4, ?, '08:00')", [todayStr]);
  run("INSERT INTO staff_attendance (staff_id, work_date, check_in) VALUES (2, ?, '10:30')", [todayStr]);

  saveDatabaseSync();
  console.log('[SEED] Demo dataset ready.');
}
