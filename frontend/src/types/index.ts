export type Kind = 'INCOME' | 'EXPENSE';

export interface User {
  id: number;
  name: string;
  email: string;
}

export interface Category {
  id: number;
  name: string;
  type: Kind;
  icon: string;
  color: string;
}

export interface Transaction {
  id: number;
  amount: number;
  type: Kind;
  description: string | null;
  transactionDate: string;
  category: Category;
}

export interface Budget {
  id: number;
  category: Category;
  limitAmount: number;
  month: number;
  year: number;
  spent: number;
  remaining: number;
  percent: number;
}

export interface MonthlyTrend {
  month: number;
  year: number;
  label: string;
  income: number;
  expense: number;
  net: number;
}

export interface CategoryBreakdown {
  categoryId: number;
  categoryName: string;
  color: string;
  amount: number;
  percentage: number;
}

export interface Summary {
  balance: number;
  income: number;
  expense: number;
  savingsRate: number;
  recentTransactions: Transaction[];
  budgets: Budget[];
  monthlyTrends: MonthlyTrend[];
  categoryBreakdown: CategoryBreakdown[];
}
