export type CategoryType = 'FOOD' | 'TRAVEL' | 'SHOPPING' | 'BILLS' | 'ENTERTAINMENT' | 'OTHER';

export interface VirtualExpense {
  id: string;
  amount: number;
  merchant: string;
  category: CategoryType;
  paymentMethod: string;
  date: number; // timestamp
  note?: string;
  source: 'NOTIFICATION' | 'MANUAL';
  status: 'UNCONFIRMED' | 'CONFIRMED';
  rawNotificationText?: string;
}

export interface AndroidFile {
  path: string;
  name: string;
  language: 'kotlin' | 'gradle' | 'xml';
  content: string;
}
