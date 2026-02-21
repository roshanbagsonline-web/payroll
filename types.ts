export interface Company {
  id: string;
  name: string;
  accountName?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  email: string;
  mobile: string;
  status: 'ACTIVE' | 'INACTIVE';
  gstNumber?: string;
  panNumber?: string;
}

export interface AuthUser {
  email: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'BRANCH';
  branchId: string | null;
}

export interface RolePermissions {
  ADMIN: string[];
  BRANCH: string[];
}

export interface Employee {
  id: string;
  branch: string;
  name: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  designation: string;
  department: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  mobile: string;
  email: string;
  basicSalary: number;
  idProofType: string;
  idNumber: string;
  uniqueId?: string;
  uanNumber?: string;
  esiNumber?: string;
  panNumber?: string;
  epfNumber?: string;
  epfActivate: 'YES' | 'NO';
  esiActivate: 'YES' | 'NO';
  incentiveStatus: 'ACTIVE' | 'INACTIVE';
  incentivePaidStatus: 'ACTIVE' | 'ON HOLD' | 'BLOCKED';
  leaveStatus: 'ACTIVE' | 'INACTIVE';
  bonusStatus: 'ACTIVE' | 'INACTIVE';
  noOfBonus: number;
  paymentStatus: 'ACTIVE' | 'ON HOLD' | 'BLOCKED';
  paymentMode: 'BANK TRANSFER' | 'CASH' | 'CHEQUE';
  employeeStatus: 'ACTIVE' | 'INACTIVE';
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED'; 
  transferStatus?: 'NONE' | 'PENDING' | 'COMPLETED';
  targetBranch?: string;
  salaryIncrease?: string;
  bankName: string;
  bankBranchName: string;
  beneficiaryName: string;
  accountNumber: string;
  accountType: 'SAVINGS' | 'CURRENT' | 'SALARY';
  ifscCode: string;
  accountStatus: 'ACTIVE' | 'INACTIVE' | 'CLOSED';
  dateOfJoin: string;
  dateOfBirth: string;
  age: number;
  hasPendingChange?: boolean;
}

export interface SystemNotification {
  id: string;
  type: 'ADVANCE' | 'TRANSFER' | 'CHANGE' | 'SYSTEM';
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  targetRole: 'ADMIN' | 'BRANCH';
  targetBranchId?: string | null;
  relatedId?: string;
}

export interface EmployeeChangeRequest {
  id: string;
  employeeId: string;
  requestedBy: string;
  requestDate: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  data: Partial<Employee>;
}

export interface MonthlyAttendanceSummary {
  id: string; 
  employeeId: string;
  month: number;
  year: number;
  presentDays: number;
  branchId: string;
}

export interface AttendanceLog {
  id: string;
  employeeId: string;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'HALFDAY' | 'OFF';
  branchId: string;
}

export interface SalaryComponent {
  basic: number;
  hra: number;
  da: number;
  specialAllowance: number;
  otAmount: number;
  grossEarnings: number;
}

export interface Deductions {
  epf: number;
  esi: number;
  profTax: number;
  tds: number;
  advanceRecovery: number;
  totalDeductions: number;
}

export interface Payslip {
  id: string;
  voucherNo: string; 
  employeeId: string;
  month: number;
  year: number;
  generatedDate: string;
  earnings: SalaryComponent;
  deductions: Deductions;
  netPay: number;
  workingDays: number;
  paidDays: number;
  lopDays: number;
  otDays: number;
}

export interface Advance {
  id: string;
  voucherNo: string; 
  employeeId: string;
  branchId: string; 
  branchName: string;
  amount: number;
  monthlyDeduction: number; 
  requestDate: string;
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Repaid';
  repaidAmount: number;
}

export interface OTRecord {
  id: string;
  employeeId: string;
  date: string;
  status: 'P' | 'A' | 'H' | '';
  otValue: number; 
  pendingOT: number;
  addLess: number;
  amount: number;
  branchId: string;
}

export interface Holiday {
  name: string;
  date: string;
}

export enum ViewState {
  LOGIN = 'LOGIN',
  DASHBOARD = 'DASHBOARD',
  COMPANIES = 'COMPANIES',
  EMPLOYEES = 'EMPLOYEES',
  ATTENDANCE = 'ATTENDANCE',
  PAYROLL = 'PAYROLL',
  ADVANCES = 'ADVANCES',
  OT_MANAGEMENT = 'OT_MANAGEMENT',
  REPORTS = 'REPORTS',
  AI_ASSISTANT = 'AI_ASSISTANT',
  SETTINGS = 'SETTINGS',
  TRANSFERS = 'TRANSFERS',
  CHANGE_REQUESTS = 'CHANGE_REQUESTS'
}