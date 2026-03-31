export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;
  amount: number;
  category: string;
  description: string;
  date: string;
  type: TransactionType;
}

export interface Budget {
  category: string;
  limit: number;
}

export const CATEGORIES = {
  income: ['Salary', 'Freelance', 'Investment', 'Gift', 'Other'],
  expense: ['Food', 'Transport', 'Rent', 'Shopping', 'Entertainment', 'Health', 'Bills', 'Other']
};

export const CATEGORY_COLORS: Record<string, string> = {
  Food: '#FF6B6B',
  Transport: '#4D96FF',
  Rent: '#6BCB77',
  Shopping: '#FFD93D',
  Entertainment: '#9B59B6',
  Health: '#E67E22',
  Bills: '#34495E',
  Other: '#95A5A6',
  Salary: '#2ECC71',
  Freelance: '#1ABC9C',
  Investment: '#3498DB',
  Gift: '#F1C40F'
};
