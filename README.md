# 🏋️ IronPulse Gym Pro v2.0 — Commercial Gym Management Desktop & LAN Suite

> **نظام إدارة الأندية الرياضية الاحترافي (ديسك توب + شبكة داخلية LAN)**  
> A commercial-grade, white-label Desktop & Local Network Gym Management System built with **Electron, React 19, TypeScript, Tailwind CSS v4, Express, and embedded SQLite** — **zero MySQL, zero AppServ, zero external database setup required.**

---

## ✨ Key Features | أبرز المميزات

### 1. 📊 Executive Dashboard (لوحة التحكم الذكية)
- Live KPIs: Active Members, Expiring Soon (7-day alert), Today's Check-Ins, Daily Revenue, Monthly Net Profit, and Pending Installment Balances.
- Interactive 14-day **Revenue vs Expenses** area chart & **Revenue by Department** analytics.
- Expiring Memberships alert list with **1-Click WhatsApp Renewal Reminders**.
- Live Check-In activity feed and Store Low-Stock alerts.

### 2. 🔫 Smart Barcode Check-In Gate (بوابة الدخول بالباركود)
- Plug-and-play support for **any USB or Bluetooth Barcode Scanner** (HID keyboard mode — including Bodecoder scanners).
- Instant validation with synthesized **Web Audio feedback** (Allowed chime, Warning double-beep for expiring/debt, Denied buzz for frozen/expired).
- Works for **both Members and Staff** (scanning a staff barcode automatically clocks them In/Out!).

### 3. 👥 Complete Member 360° CRM (المشتركين والاشتراكات)
- Auto-generated Member Barcode IDs + **Printable PVC Barcode Membership Cards**.
- Subscription **Renewal, Upgrade, Partial Installment Payments**, and **Freeze/Hold** (automatically extends the subscription end date!).
- Built-in tracking for **Guest Invitations (الدعوات)**, **InBody credits**, and **Steam/Spa credits**.
- **Printable 80mm Thermal Receipts** & **1-Click Excel (CSV UTF-8)** export.

### 4. 💪 Personal Training (PT), Group Classes & Day Passes
- **PT Packages**: Session tracking with progress bars and **automatic Coach Commission** calculations.
- **Group Classes**: Weekly timetable (CrossFit, Zumba, Boxing, etc.), member/guest enrollments, and 1-click session deduction.
- **Walk-In Day Passes**: Lightning-fast single-day tickets (Gym pass, Ladies pass, InBody, Sauna/Steam) with instant receipts.

### 5. 🧬 InBody & Printable Nutrition Plan Builder
- Track Weight, Height, auto-calculated BMI, Body Fat %, Muscle Mass, Water %, and Tape Measurements (Chest, Waist, Arms).
- Build full meal plans (Breakfast, Snacks, Lunch, Pre/Post Workout, Dinner, Forbidden Foods) and print clean A4 nutrition sheets.

### 6. 🛒 Supplements Store & Cafe POS (نقطة بيع الكافيه والمكملات)
- Barcode scan-to-cart checkout, category filtering, discounts, Cash/Visa/InstaPay/Vodafone Cash payment methods.
- Automatic stock deduction, low-stock alerts, cost-vs-sell **net profit tracking**, and instant thermal invoices.

### 7. 💰 Shifts, Cash Drawer Reconciliation & Staff Payroll
- **Shift Management**: Open shift with opening cash float, automatic tracking of Cash/Visa/Wallet inflows & expenses, Close shift with **counted vs expected cash variance report**.
- **Staff & Payroll**: Attendance clock-in/out, cash advances, bonuses, deductions, PT commissions, and automatic Net Monthly Payroll calculation.
- **Equipment Tracker**: Asset valuation and preventive maintenance schedule.

### 8. 🏷️ White-Label Ready for Commercial Resale (جاهز للبيع والتركيب لأي جيم)
- Rebrand **Gym Name (AR/EN), Address, Phone, Currency (EGP/SAR/AED/USD), Receipt Footer, and WhatsApp Country Code** directly inside Settings in 30 seconds.
- **Bilingual Arabic (RTL) + English (LTR)** + **Obsidian Dark Mode & Studio Light Mode**.
- **1-Click SQLite `.db` Backup & Restore** + **Role-Based Access Control (Admin, Manager, Receptionist, Coach)**.

---

## 🏗️ Clean Architecture

```text
ironpulse-gym/
├── electron/                 # Native Windows Desktop wrapper (auto-starts embedded API + SQLite)
│   ├── main.cjs
│   └── preload.cjs
├── server/                   # Express REST API + Embedded SQLite (sql.js, zero C++ build deps)
│   ├── index.js
│   ├── db/
│   │   ├── database.js       # Atomic disk persistence + shift auto-reconciliation
│   │   ├── schema.sql        # 18 normalized, indexed relational tables
│   │   └── seed.js           # Default admin + realistic demo gym data
│   ├── middleware/auth.js    # JWT authentication & RBAC guards
│   └── routes/               # 14 modular domain API routers
├── src/                      # React 19 + TypeScript + Tailwind CSS v4 SPA
│   ├── context/              # Auth, Theme, i18n, White-Label Settings, Toasts
│   ├── i18n/                 # Complete AR/EN dictionary
│   ├── services/             # Typed API client, Web Audio feedback, Thermal/Card Printer
│   ├── components/           # Luxury Obsidian Glass UI primitives & App Shell
│   └── pages/                # 14 full-featured operational modules
├── scripts/
│   ├── start-gym.bat         # 1-click Windows desktop launcher
│   └── build-installer.bat   # 1-click commercial .exe installer builder
└── public/assets/            # Offline-ready bespoke luxury gym visual assets
```

---

## 🚀 Quick Start (Development & Local Run)

### Prerequisites
- **Node.js 20+** (Download from [nodejs.org](https://nodejs.org))

### 1. Install Dependencies
```bash
npm install
```

### 2. Run in Desktop Mode (Electron + Embedded Backend)
```bash
npm run start:desktop
```
Or in hot-reload development mode:
```bash
npm run dev:electron
```

### 3. Run in Browser / Local LAN Server Mode
```bash
npm run build
npm start
```
Then open `http://127.0.0.1:4545` (or `http://<YOUR-PC-LAN-IP>:4545` from any tablet or second reception PC on the same gym Wi-Fi!).

### Default Demo Accounts
| Role | Username | Password |
| :--- | :--- | :--- |
| **Admin (Owner)** | `admin` | `admin123` |
| **Receptionist** | `reception` | `123456` |
| **Coach** | `coach` | `123456` |

---

## 📦 How to Package & Sell to Any Gym (طريقة التجهيز والبيع لأي جيم)

1. Run the Windows installer build command (or double-click `scripts/build-installer.bat`):
   ```bash
   npm run build:win
   ```
2. Inside the `release/` folder, you will get:
   - **`IronPulse Gym Pro Setup 2.0.0.exe`** — Professional Windows Next-Next-Finish installer with Desktop & Start Menu shortcuts.
   - **`IronPulse Gym Pro 2.0.0.exe`** — Portable single-file `.exe` (runs straight off a USB flash drive!).
3. **At the client's gym (takes 2 minutes!)**:
   - Install the `.exe` on the reception Windows PC (no Node.js, no MySQL, no AppServ needed!).
   - Plug in their USB/Bluetooth barcode scanner and 80mm thermal printer.
   - Log in as `admin`, go to **Settings**, enter the client's **Gym Name, Phone, Address, Currency**, and change the admin password.
   - Done! Their gym database is automatically stored locally and can be backed up in 1 click anytime.

---

## 📄 License
MIT License — free to customize, brand, and deploy commercially.
