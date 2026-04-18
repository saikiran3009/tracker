# Focus — Daily Productivity Dashboard
## Complete Setup & Deployment Guide

---

## 📁 Project Structure

```
focus-productivity/
├── index.html          ← Main app (single page)
├── style.css           ← All styling (Apple-inspired)
├── app.js              ← Core application logic
├── google-apps-script.js   ← Email automation (deploy to Google)
└── README.md           ← This file
```

---

## 🚀 Part 1: GitHub Pages Deployment

### Step 1 — Create GitHub Repository

1. Go to [github.com](https://github.com) and sign in
2. Click **"New"** (green button, top left)
3. Name it exactly: `focus-productivity` (or any name you like)
4. Set it to **Public** ✅
5. Leave everything else unchecked
6. Click **"Create repository"**

### Step 2 — Upload Your Files

**Option A — GitHub Web UI (easiest):**
1. In your new repo, click **"Add file"** → **"Upload files"**
2. Drag and drop: `index.html`, `style.css`, `app.js`
3. Add commit message: `"Initial commit"`
4. Click **"Commit changes"**

**Option B — Git CLI:**
```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/focus-productivity.git
git push -u origin main
```

### Step 3 — Enable GitHub Pages

1. In your repo, click **"Settings"** (top tab)
2. Scroll to **"Pages"** in the left sidebar
3. Under **"Source"**, select **"Deploy from a branch"**
4. Choose **"main"** branch → **"/ (root)"** folder
5. Click **"Save"**

### Step 4 — Access Your App

After 1–2 minutes, your app will be live at:
```
https://YOUR_USERNAME.github.io/focus-productivity/
```

✅ **Done! The app is now live.**

---

## 📧 Part 2: Email Notifications Setup

### Step 1 — Create Google Apps Script

1. Go to [script.google.com](https://script.google.com)
2. Click **"+ New project"**
3. Rename it: `Focus Email Automation`
4. Delete the default code in the editor
5. Copy-paste the entire contents of `google-apps-script.js` into the editor
6. Press **Ctrl+S** (or Cmd+S) to save

### Step 2 — Deploy as Web App

1. Click **"Deploy"** button (top right) → **"New deployment"**
2. Click the gear icon ⚙ next to "Type" → Select **"Web app"**
3. Fill in:
   - **Description:** `Focus Email Service`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone`
4. Click **"Deploy"**
5. Click **"Authorize access"** → Choose your Google account → Click **"Allow"**
6. **Copy the Web App URL** — it looks like:
   ```
   https://script.google.com/macros/s/AKfyc.../exec
   ```

### Step 3 — Configure in the App

1. Open your Focus app
2. Click the **⚙ Settings** button (top right)
3. Paste the Web App URL into **"Google Apps Script Web App URL"**
4. Enter your email address
5. Click **"Save Settings"**

✅ **Email notifications are now active!**

---

## 📊 Part 3: What the Emails Do

| Email Type | Trigger | Content |
|------------|---------|---------|
| **Failure Alert** 🚨 | Tasks incomplete at 11 PM | Missed tasks, streak lost, recovery tips |
| **Weekly Report** 📊 | Every Sunday automatically | Rating (A/B/C/D), stats, streak, coach notes |

### Rating System:
- **A** = 90–100% completion
- **B** = 75–89% completion  
- **C** = 50–74% completion
- **D** = Below 50% completion

---

## ⚙️ Part 4: App Features Guide

### Task Management
- Click **"+ Add"** to add tasks
- Tap the **circle checkbox** to complete a task
- Hover a task to see **edit ✎** and **delete ✕** buttons
- Tasks carry over to next day if incomplete

### Recurring Tasks
- Toggle "Auto-add every day" when creating a task
- Manage recurring tasks in Settings
- Default tasks: Morning Walk, Cooking, Learning, Project Work

### Streak System
- ✅ Complete ALL tasks before 11 PM → streak continues
- ❌ Any task incomplete at 11 PM → streak resets to 0

### Deadline Warning System
- 🟡 **Warning** (yellow) at 2 hours remaining
- 🔴 **Danger** (red pulsing) at 1 hour remaining  
- 🚨 **Alert** after 11 PM if tasks remain

### Data Management
- All data stored in **browser LocalStorage**
- **Export JSON** to back up your data
- **Clear All Data** to start fresh

---

## 🔧 Part 5: Customization

### Change the 11 PM Deadline

In `app.js`, find and modify:
```javascript
deadline.setHours(23, 0, 0, 0); // 23 = 11 PM
```
Change `23` to any hour (e.g., `22` for 10 PM).

### Add More Default Tasks

In `app.js`, find `settings.recurringTasks`:
```javascript
recurringTasks: [
  { title: 'Morning Walk', category: 'Health', priority: 'high', timeEst: 30 },
  { title: 'Your New Task', category: 'Work', priority: 'medium', timeEst: 45 },
  // Add more here
]
```

### Change Warning Thresholds

In `app.js`, find `updateCountdown()`:
```javascript
if (time.total <= 2 * 60 * 60 * 1000) { // 2 hours → change this
if (time.total <= 60 * 60 * 1000) {      // 1 hour → change this
```

### Add/Edit Motivational Quotes

In `app.js`, find the `QUOTES` array and add:
```javascript
{ text: "Your quote here.", author: "Author Name" },
```

---

## 🛠 Troubleshooting

### App not loading on GitHub Pages?
- Wait 5 minutes after enabling Pages
- Make sure all 3 files are in the root (not a subfolder)
- Check `index.html` is the filename (not `Index.html`)

### Emails not sending?
- Verify the Apps Script URL is correct (ends in `/exec`)
- Re-authorize the Apps Script if needed
- Check your Gmail spam folder
- Make sure "Who has access" is set to "Anyone"

### Streak not counting?
- The streak evaluates at midnight (or when you first open the app after midnight)
- All tasks must be marked complete before 11 PM
- History is stored locally — clearing browser data resets it

### Tasks disappeared?
- Tasks are stored in localStorage — they persist across sessions
- Private/Incognito mode has separate storage
- Export your data regularly using the Export button

---

## 📱 Mobile Usage

The app is fully responsive. For the best mobile experience:

**Add to Home Screen (iOS):**
1. Open in Safari
2. Tap the Share button 📤
3. Select "Add to Home Screen"
4. Tap "Add"

**Add to Home Screen (Android):**
1. Open in Chrome
2. Tap Menu (⋮)
3. Select "Add to Home screen"

---

## 🔄 Updating the App

### Via GitHub Web:
1. Go to your repo on GitHub
2. Click on the file you want to edit
3. Click the pencil ✏ icon
4. Make changes → Commit

### Via Git CLI:
```bash
git add .
git commit -m "Update app"
git push
```

GitHub Pages automatically deploys within 1–2 minutes.

---

*Built with HTML, CSS, and Vanilla JavaScript. No frameworks, no dependencies.*
