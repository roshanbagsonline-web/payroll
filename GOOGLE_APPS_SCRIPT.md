
# Google Apps Script Setup Instructions

### **CRITICAL: READ THIS FIRST**
If you update the script below, you **MUST** create a **NEW DEPLOYMENT** version.  
Simply clicking "Save" is **NOT ENOUGH**.

---

### **Step 1: Open Script Editor**
1. Open your Google Sheet shown in your screenshot.
2. In the top menu, go to **Extensions** > **Apps Script**.

### **Step 2: Paste the Code**
1. Delete any existing code in `Code.gs`.
2. Copy the code block from the **Settings** page of the app (Engine v13).
3. Click the **Save** icon (disk).

### **Step 3: Deploy as Web App**
1. Click the blue **Deploy** button (top right).
2. Click **New Deployment**.
3. **Select Type:** Web App.
4. **Description:** Sync Engine v13.
5. **Execute as:** Me (your email).
6. **Who has access:** **Anyone** (This is critical).
7. Click **Deploy**.

### **Step 4: Authorize**
1. You will be asked to "Authorize Access". 
2. Click **Authorize Access**.
3. Select your Google Account.
4. If you see "Google hasn't verified this app", click **Advanced** > **Go to ROSHAN (unsafe)**.
5. Click **Allow**.

### **Step 5: Configuration**
1. Copy the **Web App URL** (starts with `https://script.google.com/...`).
2. Go back to the React App.
3. Click **Settings** (Gear Icon) and paste the URL into the **Deployment Link** box.
4. Click **Save Link**.
