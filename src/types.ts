
export interface Feature {
  icon: React.ReactNode;
  title: string;
  description: string;
}

export interface ShowcaseItem {
  title: string;
  image: string;
}

export interface Testimonial {
  quote: string;
  name: string;
  title: string;
  avatar: string;
}

export interface PricingPlan {
  name: string;
  priceMonthly: number;
  priceYearly: number;
  features: string[];
  popular?: boolean;
}

export interface FaqItem {
  question: string;
  answer: string;
}

// New types for dashboard
export interface Client {
    id: string;
    name: string;
    email: string;
    phone: string;
    address: string;
    gstin?: string; // GST Identification Number
    companyLogo?: string; // Base64 encoded image
    legalDocument?: {
        name: string;
        data: string; // Base64 encoded file
        type: string;
    };
    createdAt: any;
}

export interface InvoiceItem {
    description: string;
    quantity: number;
    unit?: string;
    price: number;
}

export interface SavedInvoiceItem {
    id: string;
    description: string;
}

export interface InvoiceTemplate {
    id: string;
    name: string;
    background: string; // Base64 encoded image
}

export interface Invoice {
    id: string;
    client: Client;
    invoiceNumber: string;
    issueDate: string;
    dueDate: string;
    items: InvoiceItem[];
    notes: string;
    signature: string; // Base64 encoded image
    status: 'Paid' | 'Pending' | 'Overdue';
    taxRate: number;
    termsAndConditions: string;
    templateId?: string;
    paymentReceipt?: string; // Base64 encoded image of the payment proof
}

export interface Expense {
    id: string;
    category: string;
    description: string;
    amount: number;
    date: string;
    billImage: string; // Base64 encoded image of the bill/receipt
    employerName?: string;
    employeeId?: string;
}

export interface UserProfile {
    uid: string;
    firstName: string;
    lastName: string;
    displayName: string;
    email: string;
    phone: string;
    countryCode: string;
    gstin: string;
    createdAt: any;
    companyLogo?: string;
    address?: string;
    slogan?: string;
    signature?: string; // Base64 encoded image
    legalDocuments?: Array<{ name: string; data: string; type: string; }>;
    promptedForPassword?: boolean; // File name, base64 data, and mime type
}

export interface InventoryItem {
    id: string;
    name: string;
    sku: string; // Stock Keeping Unit
    category: string;
    dateOfProduction: string; // YYYY-MM-DD format
    warehouseAllocation: string;
    productionPieces?: number;
    productionKg?: number;
    salesPieces?: number;
    salesKg?: number;
    image?: string; // Base64 encoded image
}

export interface InventoryActivity {
    id: string;
    type: 'created' | 'edited' | 'deleted' | 'group-deleted';
    date: any; // Firestore timestamp
    itemName: string;
    sku: string;
    details: string; // e.g., "Logged production of 50 pcs..." or "Changed production pieces from 10 to 12."
}

export interface GroupedInventory {
    sku: string;
    name: string;
    category: string;
    image?: string;
    logs: InventoryItem[];
    totalProductionPieces: number;
    totalProductionKg: number;
    totalSalesPieces: number;
    totalSalesKg: number;
    remainingPieces: number;
    remainingKg: number;
}

export interface Employee {
    id: string;
    firstName: string;
    lastName: string;
    phone: string;
    email: string;
    address: string;
    secondaryPhone?: string;
    dateOfJoining: string; // YYYY-MM-DD
    employeeId: string;
    addressProofDocs: Array<{ name: string; data: string; type: string; }>;
    photo?: string; // base64
    createdAt: any; // Firestore timestamp
}

export type DashboardComponent = 'Dashboard' | 'Invoices' | 'Clients' | 'Inventory' | 'Expenses' | 'Reports' | 'Profile' | 'Settings' | 'Employees';