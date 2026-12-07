<div align="center">

<img src="./public/assets/gym-logo.png" alt="IronPulse Gym Pro Logo" width="110" height="110" />

# IronPulse Gym Pro

### Commercial-Grade Desktop & Local-Network Gym Management Suite

[![Version](https://img.shields.io/badge/version-2.0.0-10B981?style=for-the-badge)](https://github.com/Mohamad-shosha/ironpulse-gym-pro/releases)
[![Electron](https://img.shields.io/badge/Electron-34-47848F?style=for-the-badge&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![SQLite](https://img.shields.io/badge/SQLite-Embedded-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](./LICENSE)

<br />

<img src="./public/assets/gym-hero.png" alt="IronPulse Gym Pro Banner" width="100%" />

**A self-contained, white-label fitness club management platform built for commercial resale and multi-device gym reception desks.**  
*Zero MySQL. Zero AppServ. Zero cloud lock-in. Installs in 2 minutes on any Windows PC.*

</div>

---

## Overview

**IronPulse Gym Pro** is a modern, full-stack desktop and LAN management suite engineered to replace legacy fitness-club software with a fast, offline-first architecture and a refined dual-theme interface (**Obsidian Dark Mode** & **Studio Light Mode**) supporting full **English (LTR)** and **Arabic (RTL)** localization.

An embedded Express REST API and portable SQLite database (`sql.js`) run directly inside the Electron main process—allowing both single-machine desktop deployment and simultaneous multi-station access over a club's local Wi-Fi network (reception desks, sales workstations, and coach tablets).

---

## Core Capabilities

| Module | Key Functionality |
| :--- | :--- |
| **Executive Dashboard** | Live KPIs (Active Members, 7-Day Expiring Alerts, Daily Check-Ins, Daily Revenue, Monthly Net Profit, Pending Balances), interactive 14-day Revenue vs. Expense charts, department breakdown, low-stock alerts, and 1-click WhatsApp renewal reminders. |
| **Barcode Check-In Gate** | Plug-and-play support for USB/Bluetooth HID barcode scanners (laser & optical), synthesized Web Audio feedback (Allowed / Warning / Denied), automatic expiry & freeze validation, and unified Staff Clock-In/Out scanning. |
| **360° Member CRM** | Full member lifecycle management: auto-generated member codes, renewals, upgrades, partial installment tracking, subscription freeze/hold with automatic end-date extension, guest invitations, InBody/Steam credits, printable **ISO Code-39 PVC ID cards**, and UTF-8 Excel CSV exports. |
| **Plans & Day Passes** | Flexible tier builder (duration, session limits, freeze allowance, VIP perks) and rapid walk-in ticketing for single-day passes, standalone InBody scans, and Sauna/Steam sessions. |
| **Classes & Personal Training** | Weekly group-class schedules, capacity tracking, member/guest enrollments, PT session progress bars, and automated **Coach Commission** calculation. |
| **InBody & Nutrition Builder** | Body composition tracking (Weight, Height, auto-BMI, Body Fat %, Muscle Mass, Water %, tape measurements) paired with a customizable, printable A4 meal & nutrition plan sheet. |
| **Supplements & Cafe POS** | Barcode scan-to-cart checkout, category filtering, discounts, Cash / Visa / InstaPay / Wallet payment tracking, automatic stock deduction, cost-vs-sell net profit reporting, and **80mm thermal receipts**. |
| **Finance, Shifts & Payroll** | Open/close cash-drawer shifts with expected-vs-counted cash variance reconciliation, categorized Income/Expense/Refund ledger, staff attendance, advances/bonuses/deductions, and automatic monthly net payroll. |
| **Equipment & Assets** | Machine inventory valuation, condition tracking, and preventive service scheduling. |
| **White-Label & Backups** | 30-second club rebranding (Club Name AR/EN, Custom Logo Upload, Phone, Address, Currency, Receipt Footer), RBAC user management (`admin`, `manager`, `receptionist`, `coach`), 1-click `.db` SQLite backup/restore, and 1-click Demo Reset for fresh client deployments. |

---

## Architecture

```mermaid
flowchart LR
    subgraph Desktop["Electron Native Desktop Shell"]
        UI["React 19 + TypeScript + Tailwind v4 SPA"]
        MAIN["Electron Main Process (Single-Instance Lock & Port Fallback)"]
    end

    subgraph EmbeddedServer["Embedded Local & LAN Backend (Express :4545)"]
        AUTH["JWT Auth & RBAC Middleware"]
        API["14 Modular Domain REST Routers"]
        DB["Embedded SQLite Engine (18 Normalized Tables)"]
    end

    LAN["Secondary Reception PCs / Coach Tablets (Wi-Fi LAN)"]
    HW["USB/BT Barcode Scanner & 80mm Thermal Printer"]

    UI <--> API
    LAN <--> API
    HW <--> UI
    MAIN --> EmbeddedServer
    API --> AUTH --> DB
```

### Project Structure

```text
ironpulse-gym/
├── electron/
│   ├── main.cjs                # Electron main process, single-instance lock, embedded backend boot
│   └── preload.cjs             # Isolated contextBridge preload
├── server/
│   ├── index.js                # Express REST API & LAN static server with auto port fallback
│   ├── db/
│   │   ├── database.js         # SQLite wrapper (atomic writes, shift reconciliation, status sync)
│   │   ├── schema.sql          # 18 normalized, indexed relational tables
│   │   └── seed.js             # First-run commercial demo data seeder
│   ├── middleware/
│   │   └── auth.js             # JWT token verification & role-based access guards
│   └── routes/                 # 14 domain routers (auth, dashboard, members, plans, checkin,
│                               # daypasses, classes, pt, inbody, pos, staff, finance, equipment, settings)
├── src/
│   ├── context/                # Auth, Theme (Dark/Light), Language (AR/EN), Settings & Toast state
│   ├── i18n/                   # Complete bilingual RTL/LTR dictionary
│   ├── services/               # Typed HTTP client, Web Audio synthesizer, ISO Code-39 & thermal printer
│   ├── components/             # App shell, Sidebar/Topbar, Modal, StatCard, StatusBadge
│   └── pages/                  # 14 full-featured operational views
├── scripts/
│   ├── launch-electron.cjs     # Clean GUI launcher (strips IDE NODE env flags)
│   ├── launch-silent.vbs       # Silent Windows shortcut launcher (no console window)
│   ├── start-gym.bat           # 1-click desktop start script
│   ├── build-installer.bat     # 1-click Windows .exe installer builder
│   └── create-desktop-shortcut.bat
└── public/assets/              # Offline-ready branding assets & Windows .ico icon
```

---

## Hardware Compatibility

| Peripheral | Support Level | Notes |
| :--- | :--- | :--- |
| **USB / Bluetooth Barcode Scanners** | Plug & Play (HID) | Works out of the box with any scanner in standard keyboard-emulation mode (e.g., Bodecoder, Honeywell, Zebra). Printed member cards use genuine **ISO/IEC 16388 Code-39** SVG barcodes. |
| **80mm Thermal Receipt Printers** | Native Windows Print | Pre-formatted `@page { size: 80mm auto; }` receipts for memberships, day passes, and POS invoices. |
| **A4 / PVC Card Printers** | Native Windows Print | Dedicated print templates for Member Barcode ID Cards and InBody Nutrition Plans. |

---

## Getting Started

### Prerequisites
- **Node.js 20+** and **npm 10+**

### 1. Clone & Install
```bash
git clone https://github.com/Mohamad-shosha/ironpulse-gym-pro.git
cd ironpulse-gym-pro
npm install
```

### 2. Run as Desktop Application
```bash
npm run start:desktop
```
For hot-reload development (API + Vite + Electron):
```bash
npm run dev:electron
```

### 3. Run in Local Network (LAN Server) Mode
```bash
npm run build
npm start
```
Open `http://127.0.0.1:4545` locally, or open `http://<HOST-LAN-IP>:4545` from any device on the same Wi-Fi network (LAN IPs are displayed inside **Settings**).

### Default Demo Accounts

| Role | Username | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` | Full system access, RBAC, branding, backup/restore, demo reset |
| **Receptionist** | `reception` | `123456` | Check-in, members, day passes, POS, shifts |
| **Coach** | `coach` | `123456` | Check-in, PT packages, classes, InBody & nutrition |

---

## Commercial Packaging & Client Deployment

Build production Windows deliverables (`.exe` Setup Installer + Portable `.exe`) with a single command:

```bash
npm run build:win
```

Outputs are generated inside `release/`:
- **`IronPulse Gym Pro Setup 2.0.0.exe`** — Standard Windows NSIS installer with custom icon, Desktop Shortcut, and Start Menu entry.
- **`IronPulse Gym Pro 2.0.0.exe`** — Standalone portable executable.

### Deploying to a New Gym (2-Minute Setup)
1. Run `IronPulse Gym Pro Setup 2.0.0.exe` on the club's reception Windows PC (no Node.js, MySQL, or external runtime required).
2. Launch **IronPulse Gym Pro** from the Desktop icon and sign in as `admin` / `admin123`.
3. Open **Settings**:
   - Enter the client's **Gym Name, Logo, Phone, Address, Currency, and Receipt Footer**.
   - Click **Reset Demo Data (Fresh Gym)** to wipe sample records permanently.
   - Create staff accounts and update the admin password.
4. Connect the club's barcode scanner and thermal printer—the database persists automatically at `%APPDATA%\IronPulse Gym Pro\gym-data\gym.db` and supports 1-click `.db` backups anytime.

---

## Tech Stack

- **Desktop Runtime:** Electron 34 + Electron Builder
- **Frontend:** React 19, TypeScript 5.7, Vite 6, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend:** Node.js, Express 4, JWT (`jsonwebtoken`), `bcryptjs`, `multer`
- **Database:** Embedded SQLite via `sql.js` (zero C++ native build toolchain required)

---

## License

Released under the [MIT License](./LICENSE). Free for personal, portfolio, and commercial white-label deployment.
