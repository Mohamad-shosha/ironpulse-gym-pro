import express from 'express';
import { all, get, syncMemberStatuses } from '../db/database.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, (req, res) => {
  syncMemberStatuses();

  const today = new Date().toISOString().slice(0, 10);
  const in7DaysDate = new Date();
  in7DaysDate.setDate(in7DaysDate.getDate() + 7);
  const in7Days = in7DaysDate.toISOString().slice(0, 10);

  const monthPrefix = today.slice(0, 7);

  const activeMembers = get("SELECT COUNT(*) as c FROM members WHERE status = 'active'")?.c || 0;
  const frozenMembers = get("SELECT COUNT(*) as c FROM members WHERE status = 'frozen'")?.c || 0;
  const expiredMembers = get("SELECT COUNT(*) as c FROM members WHERE status = 'expired'")?.c || 0;
  const totalMembers = get('SELECT COUNT(*) as c FROM members')?.c || 0;

  const expiringSoon = all(
    `SELECT id, member_code, full_name, phone, plan_name, end_date, balance_due
     FROM members
     WHERE status = 'active' AND end_date != '' AND end_date >= ? AND end_date <= ?
     ORDER BY end_date ASC LIMIT 12`,
    [today, in7Days]
  );

  const membersWithBalance = get('SELECT COUNT(*) as c, COALESCE(SUM(balance_due), 0) as total FROM members WHERE balance_due > 0');

  const todayCheckIns = get("SELECT COUNT(*) as c FROM attendance WHERE substr(created_at, 1, 10) = ?", [today])?.c || 0;

  const todayIncome = get(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE tx_type = 'income' AND substr(created_at, 1, 10) = ?",
    [today]
  )?.total || 0;

  const todayExpenses = get(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE tx_type IN ('expense', 'refund') AND substr(created_at, 1, 10) = ?",
    [today]
  )?.total || 0;

  const monthIncome = get(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE tx_type = 'income' AND substr(created_at, 1, 7) = ?",
    [monthPrefix]
  )?.total || 0;

  const monthExpenses = get(
    "SELECT COALESCE(SUM(amount), 0) as total FROM transactions WHERE tx_type IN ('expense', 'refund') AND substr(created_at, 1, 7) = ?",
    [monthPrefix]
  )?.total || 0;

  const activeShift = get("SELECT * FROM shifts WHERE status = 'open' ORDER BY id DESC LIMIT 1");
  const lowStockProducts = all('SELECT id, name, stock, min_stock FROM products WHERE active = 1 AND stock <= min_stock ORDER BY stock ASC LIMIT 8');
  const recentCheckIns = all('SELECT * FROM attendance ORDER BY id DESC LIMIT 10');

  // 14-day Revenue & Expense chart
  const revenueSeries = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const ds = d.toISOString().slice(0, 10);
    const inc = get("SELECT COALESCE(SUM(amount), 0) as t FROM transactions WHERE tx_type = 'income' AND substr(created_at, 1, 10) = ?", [ds])?.t || 0;
    const exp = get("SELECT COALESCE(SUM(amount), 0) as t FROM transactions WHERE tx_type IN ('expense', 'refund') AND substr(created_at, 1, 10) = ?", [ds])?.t || 0;
    const att = get("SELECT COUNT(*) as c FROM attendance WHERE substr(created_at, 1, 10) = ?", [ds])?.c || 0;
    revenueSeries.push({
      date: ds.slice(5),
      fullDate: ds,
      income: Math.round(inc),
      expense: Math.round(exp),
      checkins: att,
    });
  }

  // Revenue by Category (last 30 days)
  const revenueByCategory = all(
    `SELECT category, ROUND(SUM(amount), 2) as total
     FROM transactions
     WHERE tx_type = 'income'
     GROUP BY category
     ORDER BY total DESC`
  );

  res.json({
    kpis: {
      totalMembers,
      activeMembers,
      frozenMembers,
      expiredMembers,
      expiringSoonCount: expiringSoon.length,
      todayCheckIns,
      todayIncome,
      todayExpenses,
      monthIncome,
      monthExpenses,
      monthNetProfit: monthIncome - monthExpenses,
      pendingBalancesCount: membersWithBalance?.c || 0,
      pendingBalancesTotal: membersWithBalance?.total || 0,
    },
    activeShift,
    expiringSoon,
    lowStockProducts,
    recentCheckIns,
    revenueSeries,
    revenueByCategory,
  });
});

export default router;
