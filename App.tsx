import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ViewState, Employee, Payslip, Advance, Company, AuthUser, AttendanceLog, EmployeeChangeRequest, RolePermissions, SystemNotification } from './types';
import { NAV_ITEMS, APPS_SCRIPT_CODE, DEFAULT_API_URL } from './constants';
import * as Storage from './services/storageService';
import * as PayrollService from './services/payrollService';

// Components
import EmployeeForm from './components/EmployeeForm';
import EmployeeList from './components/EmployeeList';
import PayslipView from './components/Payslip';
import SalaryAdvance from './components/SalaryAdvance';
import Reports from './components/Reports';
import AiAssistant from './components/AiAssistant';
import CompanyManagement from './components/CompanyManagement';
import OTManagement from './components/OTManagement';
import Attendance from './components/Attendance';
import PayrollRun from './components/PayrollRun';
import Settings from './components/Settings';
import TransferManagement from './components/TransferManagement';

// Icons
import { 
  Trash2, Search, Briefcase, RefreshCw, IndianRupee, Users, 
  UserCheck, Bell, Clock, Building2, LogOut, ShieldCheck, 
  Key, Mail, Loader2, UserPlus, CheckCircle, UserX, Calendar,
  ShieldAlert, Info, Database, FileJson, Upload, Copy, Server, Terminal, Save, AlertCircle, Check, 
  ChevronRight, ArrowRight, Printer, ListChecks, CalendarDays, ChevronLeft, CalendarRange,
  Zap, TrendingUp, History, UserCog, ArrowLeftRight, XCircle, FileSpreadsheet, Eye, X, CreditCard, Sparkles, Shield
} from 'lucide-react';

const SUPER_ADMIN_EMAIL = 'superadmin@roshan.com';
const ADMIN_EMAIL = 'admin@roshan.com';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginError, setLoginError] = useState('');
  
  const [view, setView] = useState<string>(ViewState.DASHBOARD);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [payslips, setPayslips] = useState<Payslip[]>([]);
  const [advances, setAdvances] = useState<Advance[]>([]);
  const [changeRequests, setChangeRequests] = useState<EmployeeChangeRequest[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [permissions, setPermissions] = useState<RolePermissions>(Storage.getPermissions());
  
  const branding = Storage.getGlobalBranding();
  const [isLogoVerified, setIsLogoVerified] = useState(false);
  
  const [isSyncing, setIsSyncing] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | undefined>(undefined);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [viewPayslip, setViewPayslip] = useState<Payslip | null>(null);

  const [runMonth, setRunMonth] = useState(new Date().getMonth());
  const [runYear, setRunYear] = useState(new Date().getFullYear());

  const isAdminLevel = currentUser?.role === 'SUPER_ADMIN' || currentUser?.role === 'ADMIN';

  // FIX: Isolated Auth Initialization to prevent Loop #185
  useEffect(() => {
    const savedUser = localStorage.getItem('roshan_auth_user');
    if (savedUser) {
      try {
        setCurrentUser(JSON.parse(savedUser));
      } catch (e) {
        localStorage.removeItem('roshan_auth_user');
      }
    }
  }, []);

  useEffect(() => {
    refreshLocalData();
    if (currentUser) {
      handleSyncFromSheet(true);
    }

    const syncInterval = setInterval(() => {
      if (currentUser) handleSyncFromSheet(true);
    }, 60000);

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'roshan_permissions') setPermissions(Storage.getPermissions());
      if (e.key === 'roshan_global_logo' || e.key === 'roshan_global_name') window.location.reload(); 
      if (e.key === 'roshan_notifications') setNotifications(Storage.getNotifications());
    };

    window.addEventListener('storage', handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(syncInterval);
    };
  }, [currentUser?.email]); // Use email as key to prevent redundant object identity triggers

  useEffect(() => {
    if (branding.logo) {
      const img = new window.Image();
      img.onload = () => setIsLogoVerified(true);
      img.onerror = () => setIsLogoVerified(false);
      img.src = branding.logo;
    } else {
      setIsLogoVerified(false);
    }
  }, [branding.logo]);

  const refreshLocalData = () => {
    setEmployees(Storage.getEmployees());
    setCompanies(Storage.getCompanies());
    setPayslips(Storage.getPayslips());
    setAdvances(Storage.getAdvances());
    setChangeRequests(Storage.getChangeRequests());
    setAttendanceLogs(Storage.getAttendanceLogs());
    setPermissions(Storage.getPermissions());
    setNotifications(Storage.getNotifications());
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const email = loginEmail.trim().toLowerCase();
    
    if (email === SUPER_ADMIN_EMAIL) {
      const user: AuthUser = { email, role: 'SUPER_ADMIN', branchId: null };
      setCurrentUser(user);
      localStorage.setItem('roshan_auth_user', JSON.stringify(user));
      setLoginError('');
      return;
    }

    if (email === ADMIN_EMAIL) {
      const user: AuthUser = { email, role: 'ADMIN', branchId: null };
      setCurrentUser(user);
      localStorage.setItem('roshan_auth_user', JSON.stringify(user));
      setLoginError('');
      return;
    }

    const branch = companies.find(c => c.email.toLowerCase() === email);
    if (branch) {
      const user: AuthUser = { email, role: 'BRANCH', branchId: branch.id };
      setCurrentUser(user);
      localStorage.setItem('roshan_auth_user', JSON.stringify(user));
      setLoginError('');
      return;
    }

    setLoginError('Invalid Node Credentials.');
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('roshan_auth_user');
    setLoginEmail('');
    setLoginError('');
    setView(ViewState.DASHBOARD);
  };

  const handleSyncFromSheet = async (silent = false) => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      const [empData, coData, attData, monAttData, advData, notifData] = await Promise.all([
        Storage.fetchFromSheet(),
        Storage.fetchCompaniesFromSheet(),
        Storage.fetchAttendanceFromSheet(),
        Storage.fetchMonthlyAttendanceFromSheet(),
        Storage.fetchAdvancesFromSheet(),
        Storage.fetchNotificationsFromSheet()
      ]);
      
      if (empData) { Storage.setEmployees(empData); setEmployees(empData); }
      if (coData) { Storage.setCompanies(coData); setCompanies(coData); }
      if (attData) { Storage.setAttendanceLogs(attData); setAttendanceLogs(attData); }
      if (monAttData) { Storage.setMonthlyAttendance(monAttData); }
      if (advData) { localStorage.setItem('roshan_advances', JSON.stringify(advData)); setAdvances(advData); }
      if (notifData) { Storage.setNotifications(notifData); setNotifications(notifData); }
      
      if (!silent) alert("Master cloud database synchronized successfully.");
    } catch (e) {
      if (!silent) console.error("Cloud Sync Failed.");
    } finally {
      setIsSyncing(false);
    }
  };

  const createNotification = async (type: SystemNotification['type'], title: string, message: string, role: 'ADMIN' | 'BRANCH', branchId?: string | null) => {
    const notif: SystemNotification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      type,
      title,
      message,
      timestamp: new Date().toISOString(),
      isRead: false,
      targetRole: role,
      targetBranchId: branchId || null
    };
    await Storage.saveNotification(notif);
    setNotifications(Storage.getNotifications());
  };

  const handleSaveEmployee = async (emp: Employee) => {
    setIsPushing(true);
    const isNew = !employees.some(e => e.id === emp.id);
    await Storage.saveEmployee(emp);
    
    if (currentUser?.role === 'BRANCH' && isNew) {
      createNotification('CHANGE', 'New Employee Registered', `Branch ${currentUser.branchId} added ${emp.name}. Awaiting Approval.`, 'ADMIN', currentUser.branchId);
      createNotification('CHANGE', 'Registration Submitted', `Registration for ${emp.name} was sent to Admin for verification.`, 'BRANCH', currentUser.branchId);
    }

    refreshLocalData();
    setIsPushing(false);
    setIsFormOpen(false);
  };

  const handleTransferRequest = async (emp: Employee, targetBranch: string) => {
    const updated = { ...emp, transferStatus: 'PENDING' as const, targetBranch };
    await Storage.saveEmployee(updated);
    
    if (currentUser?.role === 'BRANCH') {
      const branchName = getBranchName(currentUser.branchId);
      createNotification('TRANSFER', 'Transfer Request Issued', `Branch ${branchName} requested transfer of ${emp.name} to ${targetBranch}.`, 'ADMIN', currentUser.branchId);
      createNotification('TRANSFER', 'Transfer Pending', `Transfer request for ${emp.name} submitted for Admin authorization.`, 'BRANCH', currentUser.branchId);
    }

    refreshLocalData();
    setIsTransferModalOpen(false);
    setSelectedEmployee(undefined);
    alert("Transfer request submitted for Admin authorization.");
  };

  const handleTransferAction = async (emp: Employee, action: 'APPROVE' | 'REJECT') => {
    const originBranchId = emp.branch;
    if (action === 'APPROVE') {
      const updated = { ...emp, branch: emp.targetBranch || emp.branch, transferStatus: 'NONE' as const, targetBranch: '' };
      await Storage.saveEmployee(updated);
      createNotification('TRANSFER', 'Transfer Authorized', `Transfer of ${emp.name} to branch ${emp.targetBranch} has been approved.`, 'BRANCH', originBranchId);
      createNotification('TRANSFER', 'Transfer Authorized', `Personnel ${emp.name} has been transferred to your branch.`, 'BRANCH', emp.targetBranch);
    } else {
      const updated = { ...emp, transferStatus: 'NONE' as const, targetBranch: '' };
      await Storage.saveEmployee(updated);
      createNotification('TRANSFER', 'Transfer Declined', `Transfer request for ${emp.name} was rejected by Admin.`, 'BRANCH', originBranchId);
    }
    refreshLocalData();
  };

  const handleSaveAttendance = async (log: AttendanceLog) => {
    await Storage.saveAttendanceLog(log);
    setAttendanceLogs(Storage.getAttendanceLogs());
  };

  const handleProcessPayroll = async (slip: Payslip) => {
    await Storage.savePayslip(slip);
    setPayslips(Storage.getPayslips());
  };

  const getScopedEmployees = () => {
    if (!currentUser) return [];
    if (isAdminLevel) return employees;
    return employees.filter(emp => emp.branch === currentUser.branchId);
  };

  // STABILIZE SCOPED DATA TO PREVENT LOOP #185
  const memoEmployees = useMemo(() => getScopedEmployees(), [employees, currentUser?.branchId]);
  
  const filteredEmployees = useMemo(() => memoEmployees.filter(emp => {
    const searchStr = `${emp.name} ${emp.id}`.toLowerCase();
    return searchStr.includes(searchTerm.toLowerCase());
  }), [memoEmployees, searchTerm]);

  const getBranchName = (id: string | null) => companies.find(c => c.id === id)?.name || id || 'CENTRAL SYSTEM';

  const userNotifications = useMemo(() => notifications.filter(n => {
    if (isAdminLevel) return n.targetRole === 'ADMIN';
    return n.targetRole === 'BRANCH' && n.targetBranchId === currentUser?.branchId;
  }), [notifications, currentUser?.branchId, isAdminLevel]);

  const unreadCount = useMemo(() => userNotifications.filter(n => String(n.isRead) === 'false').length, [userNotifications]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 font-sans">
        <div className="w-full max-w-md bg-white rounded-[40px] shadow-2xl overflow-hidden p-12 animate-scale-in">
          <div className="flex flex-col items-center mb-10 text-center">
            <div className="bg-slate-900 p-5 rounded-[24px] shadow-2xl mb-8 flex items-center justify-center">
              {branding.logo && isLogoVerified ? (
                <img src={branding.logo} className="w-12 h-12 object-contain" alt="Logo" />
              ) : (
                <ShieldCheck size={48} className="text-teal-400" />
              )}
            </div>
            <h1 className="text-4xl font-black text-slate-900 tracking-tighter uppercase leading-none">
                {branding.name}<span className="text-teal-600">HR</span>
            </h1>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.4em] mt-3">Gateway Access System</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="block text-[11px] font-black text-slate-500 uppercase tracking-widest ml-1">Identity Verification</label>
              <div className="relative group">
                <Mail size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-teal-500 transition-colors" />
                <input type="email" value={loginEmail} onChange={(e) => setLoginEmail(e.target.value)} placeholder="name@roshan.com" required className="w-full pl-14 pr-6 py-5 bg-slate-50 border-2 border-slate-100 rounded-3xl font-bold text-slate-800 outline-none focus:border-teal-500 transition-all placeholder-slate-300"/>
              </div>
            </div>
            {loginError && <div className="text-rose-600 text-[10px] font-black uppercase text-center bg-rose-50 p-4 rounded-2xl border border-rose-100">{loginError}</div>}
            <button type="submit" className="w-full py-6 bg-slate-900 hover:bg-slate-800 text-white rounded-[32px] font-black text-xs uppercase tracking-[0.2em] shadow-2xl transition-all flex items-center justify-center gap-3"><Key size={20} className="text-teal-400" /> Authenticate User</button>
          </form>
        </div>
      </div>
    );
  }

  const activeBranchName = getBranchName(currentUser.branchId);
  const activeStaffCount = memoEmployees.filter(e => e.employeeStatus === 'ACTIVE').length;
  const pendingAdvances = advances.filter(a => a.status === 'Pending').length;
  const currentMonthPayslips = payslips.filter(p => p.month === runMonth && p.year === runYear);
  const totalNetPayroll = currentMonthPayslips.reduce((sum, p) => sum + p.netPay, 0);

  const visibleNavItems = NAV_ITEMS.filter(item => {
    if (currentUser.role === 'SUPER_ADMIN') return true;
    if (currentUser.role === 'ADMIN') return permissions.ADMIN.includes(item.id);
    if (currentUser.role === 'BRANCH') return permissions.BRANCH.includes(item.id);
    return false;
  });

  return (
    <div className="flex h-screen bg-slate-50/50 overflow-hidden font-sans">
      <aside className={`bg-slate-900 text-white flex flex-col transition-all duration-300 ${isSidebarOpen ? 'w-64' : 'w-24'} fixed h-full z-20 md:relative shadow-2xl no-print`}>
        <div className="p-8 flex items-center gap-4 border-b border-slate-800">
          <div className="w-10 h-10 bg-teal-500 rounded-2xl flex items-center justify-center shrink-0 shadow-lg cursor-pointer overflow-hidden" onClick={() => setSidebarOpen(!isSidebarOpen)}>
            {branding.logo && isLogoVerified ? (
                <img src={branding.logo} className="w-full h-full object-cover" alt="L" />
            ) : (
                <Briefcase size={22} className="text-white" />
            )}
          </div>
          {isSidebarOpen && <span className="font-black text-2xl tracking-tighter uppercase truncate">{branding.name}</span>}
        </div>
        <nav className="flex-1 py-10 px-4 space-y-2 overflow-y-auto">
          {visibleNavItems.map(item => {
            const Icon = (item as any).icon;
            const active = view === item.id;
            return (
              <button key={item.id} onClick={() => setView(item.id)} className={`w-full flex items-center gap-5 px-5 py-4 rounded-[20px] transition-all ${active ? 'bg-teal-600 text-white shadow-xl shadow-teal-600/30' : 'text-slate-500 hover:bg-slate-800/50 hover:text-white'}`}>
                <Icon size={22} className="shrink-0" />
                {isSidebarOpen && <span className="text-[11px] font-black uppercase tracking-widest">{item.label}</span>}
              </button>
            );
          })}
        </nav>
        <div className="p-6 bg-slate-800/40 m-5 rounded-[28px] border border-slate-700/50 backdrop-blur-md">
          <div className="flex flex-col gap-3">
             <div className="flex items-center gap-2">
                <Shield size={14} className={isAdminLevel ? 'text-teal-400' : 'text-amber-400'} />
                <div className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em]">{isSidebarOpen ? currentUser.role.replace('_', ' ') : ''}</div>
             </div>
             <div className="text-xs font-bold text-white truncate leading-tight">{isSidebarOpen ? activeBranchName : ''}</div>
             <button onClick={handleLogout} className="flex items-center gap-2 text-[10px] font-black uppercase text-rose-400 hover:text-rose-300 transition-colors py-2"><LogOut size={16} /> {isSidebarOpen ? 'Exit' : ''}</button>
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="bg-white border-b border-slate-200 h-24 flex items-center justify-between px-12 shrink-0 z-10 shadow-sm no-print relative">
          <div className="flex items-center gap-10">
             <div className="hidden md:flex items-center gap-4 text-slate-400 bg-slate-50 px-6 py-3.5 rounded-[24px] text-sm w-96 border border-slate-100 focus-within:border-teal-500 transition-all">
                <Search size={20} className="text-slate-300" />
                <input type="text" placeholder={`Search Global Database...`} className="bg-transparent outline-none w-full font-bold text-xs" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}/>
             </div>
             <div className="flex items-center gap-3 px-5 py-2.5 bg-indigo-50 border-2 border-indigo-100 rounded-[20px]">
                <Building2 size={18} className="text-indigo-600" />
                <span className="text-[10px] font-black text-indigo-700 uppercase tracking-widest">{activeBranchName}</span>
             </div>
          </div>
          <div className="flex items-center gap-8">
             <div className="relative">
                <button 
                  onClick={() => setIsNotifOpen(!isNotifOpen)}
                  className={`p-4 rounded-2xl transition-all relative ${unreadCount > 0 ? 'bg-rose-50 text-rose-600 border border-rose-100 shadow-lg shadow-rose-100/50' : 'bg-slate-50 text-slate-400 hover:bg-slate-100 border border-slate-100'}`}
                >
                  <Bell size={20} className={unreadCount > 0 ? 'animate-bounce' : ''} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-600 text-white text-[10px] font-black flex items-center justify-center rounded-full border-2 border-white shadow-lg">
                      {unreadCount}
                    </span>
                  )}
                </button>
                
                {isNotifOpen && (
                  <div className="absolute right-0 mt-4 w-96 bg-white rounded-3xl shadow-[0_32px_128px_-20px_rgba(0,0,0,0.5)] border border-slate-100 overflow-hidden z-[100] animate-fade-in">
                    <div className="p-6 bg-slate-900 flex justify-between items-center">
                      <h3 className="text-xs font-black text-white uppercase tracking-widest">System Alerts</h3>
                      <button onClick={async () => { Storage.clearAllNotifications(); refreshLocalData(); }} className="text-[10px] font-black text-rose-400 uppercase tracking-widest hover:text-rose-300">Clear All</button>
                    </div>
                    <div className="max-h-[400px] overflow-y-auto divide-y divide-slate-50">
                      {userNotifications.length === 0 ? (
                        <div className="p-10 text-center text-slate-300 uppercase font-black text-[10px] tracking-widest">No New Alerts</div>
                      ) : (
                        userNotifications.map(n => (
                          <div key={n.id} onClick={async () => { await Storage.markNotificationRead(n.id); refreshLocalData(); }} className={`p-6 hover:bg-slate-50 transition-colors cursor-pointer relative ${String(n.isRead) === 'false' ? 'bg-teal-50/30' : ''}`}>
                            <div className="flex items-start gap-4">
                              <div className={`p-2 rounded-xl shrink-0 ${String(n.isRead) === 'false' ? 'bg-teal-500 text-white' : 'bg-slate-100 text-slate-400'}`}>
                                {n.type === 'ADVANCE' ? <CreditCard size={14}/> : n.type === 'TRANSFER' ? <ArrowLeftRight size={14}/> : <UserCog size={14}/>}
                              </div>
                              <div className="flex-1">
                                <h4 className={`text-xs font-black uppercase mb-1 ${String(n.isRead) === 'false' ? 'text-slate-900' : 'text-slate-500'}`}>{n.title}</h4>
                                <p className="text-[11px] text-slate-400 font-bold leading-tight uppercase">{n.message}</p>
                                <span className="text-[9px] text-slate-300 font-bold uppercase mt-2 block">{new Date(n.timestamp).toLocaleString()}</span>
                              </div>
                            </div>
                            {String(n.isRead) === 'false' && <div className="absolute top-6 right-6 w-2 h-2 bg-teal-500 rounded-full"></div>}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
             </div>

             {isAdminLevel && (
               <button 
                onClick={() => handleSyncFromSheet()}
                className={`flex items-center gap-2 px-6 py-3 bg-teal-50 text-teal-600 rounded-2xl text-[10px] font-black uppercase border border-teal-100 hover:bg-teal-600 hover:text-white transition-all ${isSyncing ? 'animate-pulse' : ''}`}
               >
                  <RefreshCw size={14} className={isSyncing ? 'animate-spin' : ''} />
                  Node Syncing
               </button>
             )}
             <div className="flex flex-col items-end">
                <span className="text-[10px] font-black text-slate-400 uppercase leading-none mb-1.5">Authenticated ID</span>
                <span className="text-sm font-black text-slate-900 leading-none">{currentUser.email}</span>
             </div>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-12 bg-slate-50/50">
          {view === ViewState.DASHBOARD && (
             <div className="space-y-12 animate-fade-in no-print pb-20">
                <div className="flex justify-between items-end">
                   <div>
                      <h2 className="text-4xl font-black text-slate-900 uppercase tracking-tighter">Command Center</h2>
                      <p className="text-[11px] text-slate-400 font-bold uppercase tracking-[0.3em] mt-1">Access Level: {currentUser.role.replace('_', ' ')} • Scope: {activeBranchName}</p>
                   </div>
                   {isAdminLevel && (
                     <button onClick={() => { setSelectedEmployee(undefined); setIsFormOpen(true); }} className="flex items-center gap-3 px-8 py-4 bg-teal-600 text-white rounded-[24px] font-black text-[11px] uppercase tracking-widest shadow-xl shadow-teal-600/20 hover:scale-[1.02] transition-all"><UserPlus size={18} /> Register Personnel</button>
                   )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                   <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm flex flex-col justify-between hover:scale-[1.02] transition-transform">
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">In Scope Personnel</p>
                        <p className="text-5xl font-black text-slate-800">{activeStaffCount.toString().padStart(2, '0')}</p>
                      </div>
                      <div className="mt-8 flex items-center gap-2 text-teal-600 text-[9px] font-black uppercase">
                        <Users size={14}/> Branch Deployment
                      </div>
                   </div>

                   <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm flex flex-col justify-between hover:scale-[1.02] transition-transform">
                      <div>
                        <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest mb-1">Scoped Net Payout</p>
                        <p className="text-4xl font-black text-indigo-600">₹{totalNetPayroll.toLocaleString()}</p>
                      </div>
                      <div className="mt-8 flex items-center gap-2 text-indigo-600 text-[9px] font-black uppercase">
                        <IndianRupee size={14}/> Settled Net Pay
                      </div>
                   </div>

                   <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm flex flex-col justify-between hover:scale-[1.02] transition-transform">
                      <div>
                        <p className="text-[10px] font-black text-amber-500 uppercase tracking-widest mb-1">Pending Advances</p>
                        <p className="text-5xl font-black text-amber-600">{pendingAdvances.toString().padStart(2, '0')}</p>
                      </div>
                      <div className="mt-8 flex items-center gap-2 text-amber-600 text-[9px] font-black uppercase">
                        <CreditCard size={14}/> Needs Authorization
                      </div>
                   </div>

                   <div className="bg-white p-10 rounded-[48px] border border-slate-100 shadow-sm flex flex-col justify-between hover:scale-[1.02] transition-transform">
                      <div>
                        <p className="text-[10px] font-black text-teal-500 uppercase tracking-widest mb-1">System Health</p>
                        <p className="text-5xl font-black text-teal-600">100%</p>
                      </div>
                      <div className="mt-8 flex items-center gap-2 text-teal-600 text-[9px] font-black uppercase">
                        <TrendingUp size={14}/> Branch Efficiency
                      </div>
                   </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                   <div className="lg:col-span-2 bg-white p-12 rounded-[56px] border border-slate-100 shadow-sm">
                      <div className="flex justify-between items-center mb-10">
                         <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Quick Launch Matrix</h3>
                      </div>
                      <div className="grid grid-cols-2 gap-6">
                         {visibleNavItems.filter(i => ['REPORTS', 'ADVANCES', 'EMPLOYEES', 'AI_ASSISTANT'].includes(i.id)).map(item => (
                           <button key={item.id} onClick={() => setView(item.id)} className="flex items-center gap-6 p-8 bg-slate-50 hover:bg-slate-900 hover:text-white transition-all rounded-[32px] group text-left">
                              <div className="p-5 bg-white group-hover:bg-slate-800 rounded-[20px] text-slate-900 group-hover:text-teal-400 shadow-sm">
                                <item.icon size={28}/>
                              </div>
                              <div>
                                <div className="text-xs font-black uppercase tracking-widest mb-1">{item.label}</div>
                                <div className="text-[9px] font-bold text-slate-400 uppercase">System Module Access</div>
                              </div>
                           </button>
                         ))}
                      </div>
                   </div>
                   <div className="bg-slate-900 p-12 rounded-[56px] shadow-2xl flex flex-col justify-center items-center text-center space-y-8">
                      <div className="w-24 h-24 bg-teal-500 rounded-full flex items-center justify-center text-white shadow-xl shadow-teal-500/30 overflow-hidden">
                        {branding.logo && isLogoVerified ? (
                            <img src={branding.logo} className="w-full h-full object-cover" alt="L" />
                        ) : (
                            <CheckCircle size={48} strokeWidth={3}/>
                        )}
                      </div>
                      <div>
                        <h4 className="text-2xl font-black text-white uppercase tracking-tighter leading-none mb-3">System Verified</h4>
                        <p className="text-xs text-slate-400 font-bold uppercase tracking-widest leading-loose">Access: {currentUser.role.replace('_', ' ')}<br/>Scope: {activeBranchName}</p>
                      </div>
                      <div className="pt-6 border-t border-slate-800 w-full text-[9px] font-black text-teal-400 uppercase tracking-[0.4em]">{branding.name} PLATFORM v24.1</div>
                   </div>
                </div>
             </div>
          )}
          
          {view === ViewState.REPORTS && <Reports employees={memoEmployees} payslips={payslips} advances={advances} attendance={attendanceLogs} otRecords={Storage.getOTRecords()} />}
          {view === ViewState.ATTENDANCE && <Attendance employees={memoEmployees} attendanceLogs={attendanceLogs} onSave={handleSaveAttendance} />}
          {view === ViewState.PAYROLL && isAdminLevel && <PayrollRun employees={memoEmployees} payslips={payslips} advances={advances} attendanceLogs={attendanceLogs} onProcess={handleProcessPayroll} onViewSlip={(slip) => setViewPayslip(slip)} />}
          {view === ViewState.TRANSFERS && isAdminLevel && <TransferManagement employees={employees} companies={companies} currentUser={currentUser} onAction={handleTransferAction} />}
          {view === ViewState.EMPLOYEES && <EmployeeList employees={filteredEmployees} fullEmployees={memoEmployees} companies={companies} onEdit={(emp) => { setSelectedEmployee(emp); setIsFormOpen(true); }} onDelete={(id) => { if(window.confirm("Permanent delete?")) { Storage.deleteEmployee(id); refreshLocalData(); }}} onTransferRequest={(emp) => { setSelectedEmployee(emp); setIsTransferModalOpen(true); }} currentUserRole={currentUser.role} />}
          {view === ViewState.COMPANIES && currentUser.role === 'SUPER_ADMIN' && <CompanyManagement companies={companies} onSave={(c) => { Storage.saveCompany(c); refreshLocalData(); }} onDelete={(id) => { Storage.deleteCompany(id); refreshLocalData(); }} />}
          {view === ViewState.ADVANCES && <SalaryAdvance employees={memoEmployees} advances={advances} onSave={async (a) => { 
            const isNew = !advances.some(ex => ex.id === a.id);
            const prevStatus = advances.find(ex => ex.id === a.id)?.status;
            await Storage.saveAdvance(a, currentUser.role, employees, companies); 
            if (currentUser.role === 'BRANCH' && isNew) {
              const bName = getBranchName(currentUser.branchId);
              await createNotification('ADVANCE', 'Advance Requested', `Branch ${bName} submitted a voucher for ₹${a.amount}.`, 'ADMIN', currentUser.branchId);
              await createNotification('ADVANCE', 'Advance Pending', `Your voucher ${a.voucherNo} was submitted and is pending Admin review.`, 'BRANCH', currentUser.branchId);
            } else if (isAdminLevel && a.status !== prevStatus) {
               const emp = employees.find(e => e.id === a.employeeId);
               if (emp) await createNotification('ADVANCE', `Advance ${a.status}`, `Your voucher ${a.voucherNo} was ${a.status.toLowerCase()} by Admin.`, 'BRANCH', emp.branch);
            }
            refreshLocalData(); 
          }} currentUser={currentUser} />}
          {view === ViewState.OT_MANAGEMENT && <OTManagement employees={memoEmployees} currentUser={currentUser} companies={companies} />}
          {view === ViewState.AI_ASSISTANT && <AiAssistant employees={memoEmployees} payslips={payslips} />}
          {view === ViewState.SETTINGS && currentUser.role === 'SUPER_ADMIN' && <Settings />}
        </div>
      </main>

      {isFormOpen && (
        <EmployeeForm initialData={selectedEmployee} onSave={handleSaveEmployee} onCancel={() => { setIsFormOpen(false); setSelectedEmployee(undefined); }} currentUserRole={currentUser.role} activeBranchId={currentUser.branchId} />
      )}

      {isTransferModalOpen && selectedEmployee && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center z-[60] p-6 animate-fade-in">
           <div className="bg-white rounded-[40px] p-10 w-full max-w-md shadow-2xl animate-scale-in">
             <div className="flex justify-between items-start mb-10">
                <div className="p-4 bg-indigo-50 rounded-2xl text-indigo-600"><ArrowLeftRight size={32}/></div>
                <button onClick={() => setIsTransferModalOpen(false)} className="text-slate-300 hover:text-slate-900 transition-colors p-2"><X size={24}/></button>
             </div>
             <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter leading-none mb-2">Request Transfer</h3>
             <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mb-10">Movement of {selectedEmployee.name}</p>
             <div className="space-y-8">
                <div>
                    <label className="block text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2 ml-1">Target Branch Node</label>
                    <select className="w-full bg-slate-50 border-2 border-slate-100 rounded-2xl p-4 font-black text-[11px] text-slate-800 outline-none focus:border-indigo-500 transition-all cursor-pointer uppercase" onChange={e => setSelectedEmployee({ ...selectedEmployee, targetBranch: e.target.value })}>
                        <option value="">SELECT DESTINATION</option>
                        {companies.filter(c => c.id !== selectedEmployee.branch).map(c => (
                            <option key={c.id} value={c.id}>{c.name} ({c.id})</option>
                        ))}
                    </select>
                </div>
                <div className="flex gap-4 pt-4">
                    <button onClick={() => setIsTransferModalOpen(false)} className="flex-1 py-5 text-[11px] font-black text-slate-400 uppercase tracking-widest hover:bg-slate-50 rounded-2xl transition-all">Cancel</button>
                    <button onClick={() => handleTransferRequest(selectedEmployee, selectedEmployee.targetBranch || '')} className="flex-[2] py-5 bg-indigo-600 text-white rounded-2xl font-black text-[11px] uppercase tracking-widest shadow-xl shadow-indigo-600/30 hover:bg-indigo-700 transition-all" disabled={!selectedEmployee.targetBranch}>Submit Transfer</button>
                </div>
             </div>
          </div>
        </div>
      )}

      {viewPayslip && (
        <PayslipView payslip={viewPayslip} employee={employees.find(e => e.id === viewPayslip.employeeId)!} onClose={() => setViewPayslip(null)} />
      )}
    </div>
  );
};

export default App;