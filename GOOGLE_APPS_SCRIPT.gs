/**
 * ROSHAN Payroll - Master Sync Engine v34
 * INSTRUCTIONS: Deploy as Web App (Me / Anyone)
 * UPDATED: Added REASON column and verified BRANCH name syncing.
 */

const TABLES = {
  COMPANIES: "Company Data",
  EMPLOYEES: "Employee Data",
  PAYSLIPS: "Payslip Records",
  ADVANCES: "Advance Records",
  OT_RECORDS: "OT Records",
  ATTENDANCE: "Attendance Logs",
  MONTHLY_ATTENDANCE: "Monthly Attendance",
  HOLIDAYS: "Holiday Setup"
};

const COMPANY_MAP = {
  id: "BR CODE",
  name: "BRANCH NAME",
  accountName: "ACCOUNT NAME",
  address: "ADDRESS",
  city: "CITY",
  pincode: "PINCODE",
  state: "STATE NAME",
  gstNumber: "GST NO",
  panNumber: "PAN NO",
  email: "E-MAIL",
  mobile: "MOBILE NUMBER",
  status: "STATUS"
};

const EMPLOYEE_MAP = {
  id: "EMP ID",
  name: "EMP NAME",
  branch: "BRANCH CODE",
  branchName: "BRANCH NAME",
  gender: "GENDER",
  designation: "DESIGNATION",
  department: "DEPARTMENT",
  dateOfJoin: "JOINING DATE",
  dateOfBirth: "DOB",
  age: "AGE",
  mobile: "MOBILE NUMBER",
  email: "EMAIL",
  basicSalary: "BASIC SALARY",
  address: "ADDRESS",
  city: "CITY",
  state: "STATE",
  pincode: "PINCODE",
  idProofType: "ID PROOF TYPE",
  idNumber: "ID NUMBER",
  panNumber: "PAN",
  uanNumber: "UAN",
  esiNumber: "ESI NUMBER",
  epfNumber: "EPF NUMBER",
  epfActivate: "EPF ACTIVE",
  esiActivate: "ESI ACTIVE",
  incentiveStatus: "INCENTIVE ACTIVATED",
  incentivePaidStatus: "INCENTIVE PAID STATUS",
  bonusStatus: "BONUS ACTIVATED",
  leaveStatus: "LEAVE ENTRY ACTIVATE",
  paymentStatus: "PAYMENT STATUS",
  paymentMode: "PAYMENT MODE",
  bankName: "BANK NAME",
  bankBranchName: "BANK BRANCH",
  beneficiaryName: "BENEFICIARY NAME",
  accountNumber: "ACCOUNT NUMBER",
  ifscCode: "IFSC",
  accountType: "ACCOUNT TYPE",
  employeeStatus: "STATUS",
  transferStatus: "TRANSFER STATUS",
  targetBranch: "TARGET BRANCH"
};

const ADVANCE_MAP = {
  voucherNo: "VOUCHER",
  employeeId: "EMP ID",
  empName: "EMP NAME",
  branchName: "BRANCH",
  requestDate: "TRANSACTION DATE",
  basicSalary: "BASIC SALARY",
  amount: "ADVANCE AMOUNT",
  monthlyDeduction: "EMI AMOUNT",
  installmentMonths: "INSTALLMENT MONTH",
  repaidAmount: "RECEIVED AMOUNT",
  status: "STATUS",
  reason: "REASON"
};

const ATTENDANCE_MAP = {
  id: "LOG ID",
  employeeId: "EMP ID",
  date: "DATE",
  status: "STATUS",
  branchId: "BRANCH CODE"
};

const MONTHLY_ATTENDANCE_MAP = {
  id: "ENTRY ID",
  employeeId: "EMP ID",
  month: "MONTH",
  year: "YEAR",
  presentDays: "PRESENT DAYS",
  branchId: "BRANCH CODE"
};

const HOLIDAY_MAP = {
  id: "FESTIVAL NAME",
  name: "FESTIVAL NAME",
  date: "DATE"
};

function doGet(e) {
  if (!e || !e.parameter || !e.parameter.action) {
    return ContentService.createTextOutput("ROSHAN Engine v34 is Online.")
      .setMimeType(ContentService.MimeType.TEXT);
  }
  
  const action = e.parameter.action;
  if (action === "GET_ALL_EMPLOYEES") return fetchData(TABLES.EMPLOYEES, EMPLOYEE_MAP);
  if (action === "GET_ALL_COMPANIES") return fetchData(TABLES.COMPANIES, COMPANY_MAP);
  if (action === "GET_ALL_ADVANCES") return fetchData(TABLES.ADVANCES, ADVANCE_MAP);
  if (action === "GET_ALL_HOLIDAYS") return fetchData(TABLES.HOLIDAYS, HOLIDAY_MAP);
  if (action === "GET_ALL_ATTENDANCE") return fetchData(TABLES.ATTENDANCE, ATTENDANCE_MAP);
  if (action === "GET_ALL_MONTHLY_ATTENDANCE") return fetchData(TABLES.MONTHLY_ATTENDANCE, MONTHLY_ATTENDANCE_MAP);
  if (action === "ping") return responseSuccess({ status: "ok", engine: "ROSHAN v34" });
  
  return responseError("Unknown action: " + action);
}

function doPost(e) {
  try {
    if (!e || !e.postData) return responseError("No data received");
    const payload = JSON.parse(e.postData.contents);
    const action = payload.action;
    
    if (action === "SAVE_COMPANY") return saveData(TABLES.COMPANIES, COMPANY_MAP, payload.data, "BR CODE");
    if (action === "SAVE_EMPLOYEE") return saveData(TABLES.EMPLOYEES, EMPLOYEE_MAP, payload.data, "EMP ID");
    if (action === "SAVE_ADVANCE") return saveData(TABLES.ADVANCES, ADVANCE_MAP, payload.data, "VOUCHER");
    if (action === "SAVE_ATTENDANCE") return saveData(TABLES.ATTENDANCE, ATTENDANCE_MAP, payload.data, "LOG ID");
    if (action === "SAVE_MONTHLY_ATTENDANCE") return saveData(TABLES.MONTHLY_ATTENDANCE, MONTHLY_ATTENDANCE_MAP, payload.data, "ENTRY ID");
    if (action === "SAVE_HOLIDAY") return saveData(TABLES.HOLIDAYS, HOLIDAY_MAP, payload.data, "FESTIVAL NAME");
    
    return responseError("Unknown POST action: " + action);
  } catch (err) {
    return responseError("System Error: " + err.toString());
  }
}

function fetchData(sheetName, mapping) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) return responseSuccess([]);
  
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return responseSuccess([]);
  
  const headers = data[0].map(h => String(h).trim().toUpperCase());
  const rows = data.slice(1);
  const headerIdxMap = {};
  headers.forEach((h, i) => {
    if (headerIdxMap[h] === undefined) headerIdxMap[h] = i;
  });
  
  const result = rows.map(row => {
    const obj = {};
    for (const [key, headerLabel] of Object.entries(mapping)) {
      const idx = headerIdxMap[headerLabel.toUpperCase()];
      obj[key] = (idx !== undefined && row[idx] !== undefined) ? row[idx] : "";
    }
    return obj;
  }).filter(o => o.voucherNo || o.id || o.name);
  
  return responseSuccess(result);
}

function saveData(sheetName, mapping, entityData, idHeaderName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(sheetName);
  const mappingHeaders = Object.values(mapping);
  
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(mappingHeaders);
    sheet.getRange(1, 1, 1, mappingHeaders.length).setBackground("#0f172a").setFontColor("#ffffff").setFontWeight("bold");
  }
  
  const data = sheet.getDataRange().getValues();
  let headers = data[0].map(h => String(h).trim().toUpperCase());
  
  let headersChanged = false;
  mappingHeaders.forEach(h => {
    if (headers.indexOf(h.toUpperCase()) === -1) {
      sheet.getRange(1, headers.length + 1).setValue(h).setBackground("#0f172a").setFontColor("#ffffff").setFontWeight("bold");
      headers.push(h.toUpperCase());
      headersChanged = true;
    }
  });
  
  if (headersChanged) {
    headers = sheet.getDataRange().getValues()[0].map(h => String(h).trim().toUpperCase());
  }

  const headerIdxMap = {};
  headers.forEach((h, i) => {
    if (headerIdxMap[h] === undefined) headerIdxMap[h] = i;
  });
  
  let rowIndex = -1;
  const idColIdx = headerIdxMap[idHeaderName.toUpperCase()];
  const entityId = entityData.voucherNo || entityData.id || entityData.name;
  
  if (idColIdx !== undefined) {
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][idColIdx]).trim() === String(entityId).trim()) {
        rowIndex = i + 1;
        break;
      }
    }
  }

  const newRowValues = headers.map(h => {
    const key = Object.keys(mapping).find(k => mapping[k].toUpperCase() === h);
    if (!key) return "";
    const val = entityData[key];
    return (val === undefined || val === null) ? "" : val;
  });

  if (rowIndex > 0) {
    sheet.getRange(rowIndex, 1, 1, newRowValues.length).setValues([newRowValues]);
  } else {
    sheet.appendRow(newRowValues);
  }
  
  return responseSuccess({ saved: true });
}

function responseSuccess(data) {
  return ContentService.createTextOutput(JSON.stringify({ status: 'success', data: data }))
    .setMimeType(ContentService.MimeType.JSON);
}

function responseError(msg) {
  return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: msg }))
    .setMimeType(ContentService.MimeType.JSON);
}
