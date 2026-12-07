<div align="center">

<img src="./public/assets/gym-logo.png" alt="IronPulse Gym Pro Logo" width="110" height="110" style="border-radius: 22px;" />

# IronPulse Gym Pro

### Commercial Desktop & Local-Network Gym Management Suite

[![Version](https://img.shields.io/badge/version-2.0.0-10B981?style=for-the-badge)](https://github.com/Mohamad-shosha/ironpulse-gym-pro/releases)
[![Electron](https://img.shields.io/badge/Electron-34-47848F?style=for-the-badge&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![SQLite](https://img.shields.io/badge/SQLite-Embedded-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](https://www.sqlite.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](./LICENSE)

**Zero-dependency commercial fitness club operations software — no MySQL, no Apache/AppServ, no cloud lock-in.**  
Runs natively as a Windows Desktop Application with an embedded LAN server so reception desks, turnstile scanners, and coach tablets work together seamlessly out of the box.

<br />

<img src="./public/assets/gym-hero.png" alt="IronPulse Gym Pro Banner" width="100%" style="border-radius: 16px;" />

</div>

---

## Table of Contents

- [Overview](#overview)
- [Core Modules & Capabilities](#core-modules--capabilities)
- [System Architecture](#system-architecture)
- [Hardware & Peripheral Compatibility](#hardware--peripheral-compatibility)
- [Tech Stack](#tech-stack)
- [Quick Start](#quick-start)
- [Building the Commercial Windows Installer (.exe)](#building-the-commercial-windows-installer-exe)
- [White-Label Client Deployment Guide](#white-label-client-deployment-guide)
- [API Reference Summary](#api-reference-summary)
- [Project Structure](#project-structure)
- [License](#license)

---

## Overview

**IronPulse Gym Pro** was engineered to replace legacy, fragile desktop gym software (such as Swing/AppServ/MySQL setups) with a fast, modern, commercial-ready suite built for real fitness businesses.

Key architectural advantages:
- **Zero External Infrastructure:** Ships with an embedded Express REST server and file-backed SQLite (`sql.js`) database with atomic disk writes — zero database installation required on client machines.
- **Desktop + Local LAN Hybrid:** Launches as a standalone Electron desktop app with single-instance locking and automatic port fallback, while simultaneously serving any secondary reception PC or coach tablet over the gym's local Wi-Fi (`http://<LAN-IP>:4545`).
- **Dual Aesthetic & Bilingual UX:** Crafted in both **Obsidian Dark Mode** and **Studio Light Mode**, with instant 1-click switching between **English (LTR)** and **Arabic (RTL)**.
- **White-Label Ready:** Rebrand the club name, logo, address, phone, currency (`USD`, `EGP`, `SAR`, `AED`, etc.), and thermal receipt footer in under 30 seconds directly from Settings.

---

## Core Modules & Capabilities

| Module | Capabilities |
| :--- | :--- |
| **Executive Dashboard** | Real-time KPIs (Active Members, Today's Check-Ins, Daily Revenue, Monthly Net Profit, Pending Installments), 14-day Revenue vs. Expenses area chart, Department Revenue breakdown, Low-Stock alerts, and Expiring Memberships list with **1-Click WhatsApp Reminders**. |
| **Barcode Check-In Gate** | Plug-and-play support for USB/Bluetooth HID barcode scanners. Instant membership status validation (Active / Expiring Warning / Frozen / Expired / Out of Sessions / Balance Due) with synthesized **Web Audio** chimes. Automatically clocks Staff In/Out when staff barcodes are scanned. |
| **Members 360° CRM** | Complete member directory with smart status filters, auto-generated barcode IDs, Renewals & Upgrades, **Subscription Freeze/Hold** (automatically extends end dates), Partial Installment Payments, Guest Invitations, InBody & Steam/Spa credit tracking, **Printable PVC Barcode ID Cards**, and **UTF-8 Excel CSV Export**. |
| **Subscription Plans** | Fully customizable membership packages (duration in days, unlimited or fixed session counts, free invitations, InBody credits, Steam/Spa credits, freeze day limits, and custom color accents). |
| **Walk-In Day Passes** | Fast single-visit ticket counter for non-members (Daily Gym Pass, Ladies Pass, Standalone InBody, Sauna/Steam) with instant 80mm thermal receipts and automatic shift revenue posting. |
| **Group Classes** | Weekly schedule cards (CrossFit, Zumba, Boxing, Mobility, etc.), coach assignment, capacity tracking, member/guest enrollments, and 1-click session deduction. |
| **Personal Training (PT)** | PT package management with visual session progress bars, 1-click session logging, and **automatic Coach Commission calculation** feeding directly into payroll. |
| **InBody & Nutrition Builder** | Body composition tracking (Weight, Height, auto-calculated BMI, Body Fat %, Muscle Mass, Water %, and Tape Measurements) paired with a structured Meal Plan builder and printable A4 client sheets. |
| **Supplements & Cafe POS** | Dedicated retail Point of Sale with barcode scan-to-cart, category filters, discounts, multi-method checkout (`Cash`, `Visa/Card`, `InstaPay`, `Mobile Wallet`), automatic inventory deduction, low-stock alerts, cost-vs-sell profit analytics, and thermal invoices. |
| **Staff & Payroll** | Coach and employee roster, attendance clock-in/out with worked-hour calculation, cash advances, bonuses, deductions, PT commissions, and automatic monthly net payroll calculation. |
| **Shifts & Financial Treasury** | Shift-based cash drawer management: open shift with cash float, automatic ledger aggregation by payment method, close shift with **counted vs. expected cash variance reconciliation**, full P&L ledger, and Excel export. |
| **Equipment & Maintenance** | Gym machine inventory, asset valuation, condition status tracking, and preventive maintenance schedules. |
| **Settings, RBAC & Backups** | White-label branding & custom logo upload, JWT Role-Based Access Control (`Admin`, `Manager`, `Receptionist`, `Coach`), **1-Click SQLite `.db` Backup & Restore**, and a **Fresh Gym Factory Reset** tool to wipe demo data before client handover. |

---

## System Architecture

```mermaid
flowchart TB
    subgraph Desktop["Electron Desktop Host (electron/main.cjs)"]
        UI["React 19 + TypeScript + Tailwind v4 SPA"]
        Printer["ISO Code-39 Barcode & 80mm Thermal Printer Engine"]
        Audio["Web Audio Feedback Synthesizer"]
    end

    subgraph LAN["Secondary Devices on Gym Wi-Fi"]
        Tablet["Coach Tablets / 2nd Reception PC"]
    end

    subgraph Backend["Embedded Node / Express Server (:4545)"]
        Auth["JWT Auth & RBAC Middleware"]
        Routes["14 Modular REST Domain Routers"]
        DB["Embedded SQLite Engine (sql.js — Atomic Persistence)"]
    end

    File[("Local gym.db\n(%AppData%/IronPulse Gym Pro/gym-data)")]

    UI <-->|REST JSON| Auth
    Tablet <-->|Local LAN HTTP| Auth
    UI --> Printer
    UI --> Audio
    Auth --> Routes
    Routes --> DB
    DB <--> File
```

---

## Hardware & Peripheral Compatibility

- **Barcode Scanners (USB / Bluetooth HID):** Compatible with any standard keyboard-emulation scanner (including laser, CCD, and 2D wireless scanners). Printed Member ID cards use **ISO/IEC 16388 Standard Code 39** vector barcodes for first-pass optical accuracy.
- **80mm Thermal Receipt Printers:** Built-in `@page { size: 80mm auto; margin: 2mm; }` print templates render crisp high-contrast invoices for memberships, day passes, and POS sales on any Windows-installed thermal printer.
- **A4 & PVC Card Printers:** Dedicated print layouts for Member Access Cards and InBody Nutrition Reports.

---

## Tech Stack

- **Desktop Runtime:** Electron 34, Electron Builder (NSIS Windows Installer & Portable `.exe`)
- **Frontend:** React 19, TypeScript 5.7, Vite 6, Tailwind CSS v4, Recharts, Lucide Icons
- **Backend:** Node.js, Express 4, JSON Web Tokens (`jsonwebtoken`), `bcryptjs`, `multer`
- **Database:** Embedded SQLite (`sql.js` WebAssembly — zero native C++ build dependencies)

---

## Quick Start

### Prerequisites
- **Node.js 20+** ([nodejs.org](https://nodejs.org/))

### 1. Clone & Install
```bash
git clone https://github.com/Mohamad-shosha/ironpulse-gym-pro.git
cd ironpulse-gym-pro
npm install
```

### 2. Launch the Desktop Application
```bash
npm run start:desktop
```
Or, after the initial build, launch instantly in ~1 second:
```bash
npm run desktop
```
*(Windows shortcut scripts are also available in [`scripts/start-gym.bat`](./scripts/start-gym.bat) and [`scripts/create-desktop-shortcut.bat`](./scripts/create-desktop-shortcut.bat).)*

### 3. Run in Development Mode (Hot Reload)
```bash
npm run dev:electron
```

### 4. Run in Standalone Server / LAN Browser Mode
```bash
npm run build
npm start
```
Open `http://127.0.0.1:4545` locally, or `http://<YOUR-LAN-IP>:4545` from any device on the same network.

### Default Demo Credentials
| Role | Username | Password |
| :--- | :--- | :--- |
| **Admin (Owner)** | `admin` | `admin123` |
| **Receptionist** | `reception` | `123456` |
| **Coach** | `coach` | `123456` |

---

## Building the Commercial Windows Installer (.exe)

Package IronPulse Gym Pro into a standalone Windows installer (no Node.js or database setup needed on the client PC):

```bash
npm run build:win
```
*(Or double-click [`scripts/build-installer.bat`](./scripts/build-installer.bat).)*

Output artifacts generated in `release/`:
- **`IronPulse Gym Pro Setup 2.0.0.exe`** — Standard Windows NSIS installer that automatically creates Desktop & Start Menu shortcuts with the custom icon.
- **`IronPulse Gym Pro 2.0.0.exe`** — Single-file portable executable.

---

## White-Label Client Deployment Guide

Deploy IronPulse Gym Pro at a new gym in under 2 minutes:
1. Run **`IronPulse Gym Pro Setup 2.0.0.exe`** on the reception Windows PC.
2. Connect the client's USB/Bluetooth barcode scanner and 80mm thermal printer.
3. Sign in as `admin` (`admin123`) and navigate to **Settings**.
4. Update the **Gym Name (EN/AR)**, **Upload Client Logo**, **Address**, **Phone**, **Currency**, and **Receipt Footer**, then click **Save Branding**.
5. Click **Reset Demo Data (Fresh Gym)** to purge all sample records permanently and start with a clean production database.
6. Create Receptionist/Coach accounts under **User Accounts & Role Permissions** and update the default Admin password.

> **Data Location:** In packaged desktop builds, the SQLite database is stored safely at:  
> `%APPDATA%\IronPulse Gym Pro\gym-data\gym.db`  
> Administrators can download or restore full `.db` backups anytime from **Settings**.

---

## API Reference Summary

All protected routes require a `Bearer <JWT>` header obtained via `/api/auth/login`.

| Endpoint Prefix | Purpose |
| :--- | :--- |
| `POST /api/auth/login`, `/api/auth/users` | Authentication, session verification, and RBAC user management |
| `GET /api/dashboard` | Aggregated KPIs, 14-day revenue/expense series, expiring alerts, low stock |
| `GET / POST /api/members`, `/:id/renew`, `/:id/freeze`, `/:id/pay-balance`, `/:id/invite`, `/:id/use-perk` | Full 360° member lifecycle and perk credits |
| `POST /api/checkin/scan`, `GET /api/checkin` | Unified barcode check-in engine for members and staff |
| `CRUD /api/plans`, `/api/daypasses`, `/api/classes`, `/api/pt`, `/api/inbody` | Packages, walk-in passes, group classes, PT commissions, and InBody nutrition |
| `CRUD /api/pos/products`, `POST /api/pos/checkout` | Supplements & cafe inventory and POS invoicing |
| `CRUD /api/staff`, `/:id/attendance`, `/:id/transaction` | Team directory, attendance clock, advances, and payroll |
| `GET /api/finance`, `/shifts/open`, `/shifts/:id/close`, `/transaction` | Shift cash drawer reconciliation and unified P&L ledger |
| `CRUD /api/equipment` | Equipment asset inventory and maintenance tracking |
| `GET/PUT /api/settings`, `/backup`, `/restore`, `/reset-demo`, `/export/:entity` | White-label configuration, SQLite backup/restore, demo reset, and CSV export |

---

## Project Structure

```text
ironpulse-gym/
├── electron/
│   ├── main.cjs                  # Electron host, single-instance lock, embedded server bootstrap
│   └── preload.cjs               # Secure contextBridge preload script
├── server/
│   ├── index.js                  # Express API + static bundle server with auto port fallback
│   ├── db/
│   │   ├── database.js           # sql.js engine, atomic writes, shift & status sync helpers
│   │   ├── schema.sql            # 18 normalized, indexed SQLite tables
│   │   └── seed.js               # One-time commercial demo dataset & default accounts
│   ├── middleware/auth.js        # JWT verification & RBAC guards
│   └── routes/                   # 14 modular Express domain routers
├── src/
│   ├── context/AppContext.tsx    # Auth, Theme (Dark/Light), i18n (AR/EN), Settings, Toasts
│   ├── i18n/translations.ts      # Complete English & Arabic translation dictionaries
│   ├── services/
│   │   ├── api.ts                # Typed REST client with auto-session handling
│   │   ├── printer.ts            # ISO Code-39 SVG encoder, 80mm receipt, ID card & InBody print
│   │   └── sound.ts              # Zero-dependency Web Audio feedback synthesizer
│   ├── components/               # Layout shell, modals, KPI stat cards, status badges
│   └── pages/                    # 14 full operational modules
├── scripts/                      # Windows launchers, silent VBS shortcut & installer builder
└── public/assets/                # Offline-ready luxury branding visuals & Windows .ico
```

---

## License

Distributed under the **MIT License**. See [`LICENSE`](./LICENSE) for more information.
