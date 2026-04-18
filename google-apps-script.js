/**
 * ============================================================
 * FOCUS — Daily Productivity Dashboard
 * Google Apps Script — Email Automation
 * 
 * SETUP INSTRUCTIONS:
 * 1. Go to https://script.google.com
 * 2. Create a new project, paste this entire script
 * 3. Click "Deploy" → "New deployment" → Type: "Web app"
 * 4. Set "Who has access" to "Anyone"
 * 5. Copy the Web App URL into the Focus app Settings
 * ============================================================
 */

// ─────────────────────────────────────────────
// ENTRY POINT — handles POST requests from the app
// ─────────────────────────────────────────────
function doPost(e) {
  try {
    const data = JSON.parse(e.postData.contents);
    const email = data.email;
    if (!email) return jsonResponse({ success: false, error: 'No email address provided' });

    if (data.type === 'failure') {
      sendFailureAlert(email, data);
    } else if (data.type === 'weekly') {
      sendWeeklyReport(email, data);
    } else {
      return jsonResponse({ success: false, error: 'Unknown email type' });
    }

    return jsonResponse({ success: true });
  } catch (err) {
    return jsonResponse({ success: false, error: err.message });
  }
}

// Handle GET (for testing)
function doGet(e) {
  return ContentService.createTextOutput('Focus Email Service is running. Use POST requests to send emails.');
}

// ─────────────────────────────────────────────
// FAILURE ALERT EMAIL
// ─────────────────────────────────────────────
function sendFailureAlert(email, data) {
  const subject = '🚨 Focus — Task Deadline Missed';
  const date = data.date || 'today';
  const completed = data.completed || 0;
  const total = data.total || 0;
  const missed = total - completed;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;

  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; background: #f5f3ef; margin: 0; padding: 40px 20px; color: #1a1714; }
  .card { background: white; border-radius: 20px; padding: 40px; max-width: 560px; margin: 0 auto; box-shadow: 0 8px 40px rgba(0,0,0,0.08); }
  .header { text-align: center; margin-bottom: 32px; }
  .emoji { font-size: 52px; display: block; margin-bottom: 12px; }
  h1 { font-size: 28px; font-weight: 700; margin: 0 0 8px; color: #1a1714; }
  .subtitle { color: #6b6560; font-size: 16px; margin: 0; }
  .stat-row { display: flex; gap: 16px; margin: 28px 0; }
  .stat { flex: 1; background: #f8f6f2; border-radius: 14px; padding: 20px 16px; text-align: center; }
  .stat-val { font-size: 32px; font-weight: 800; display: block; margin-bottom: 4px; }
  .stat-lbl { font-size: 12px; color: #9e9890; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 600; }
  .stat.danger .stat-val { color: #c0392b; }
  .stat.ok .stat-val { color: #2d6a4f; }
  .message-box { background: #fff3f0; border: 1px solid rgba(192,57,43,0.2); border-radius: 14px; padding: 20px 24px; margin: 24px 0; }
  .message-box p { margin: 0; color: #6b1a1a; font-size: 15px; line-height: 1.6; }
  .tips { margin: 24px 0; }
  .tips h3 { font-size: 14px; text-transform: uppercase; letter-spacing: 0.06em; color: #9e9890; margin-bottom: 14px; }
  .tip { display: flex; gap: 12px; margin-bottom: 12px; align-items: flex-start; }
  .tip-icon { font-size: 18px; flex-shrink: 0; }
  .tip-text { font-size: 15px; color: #1a1714; line-height: 1.5; }
  .footer { text-align: center; margin-top: 32px; padding-top: 24px; border-top: 1px solid #f0ede8; }
  .footer p { color: #9e9890; font-size: 13px; margin: 0; }
  .streak-lost { background: rgba(192,57,43,0.06); border-radius: 14px; padding: 16px; text-align: center; margin: 20px 0; }
  .streak-lost span { font-size: 28px; display: block; margin-bottom: 6px; }
  .streak-lost p { margin: 0; font-size: 14px; color: #c0392b; font-weight: 600; }
</style>
</head>
<body>
<div class="card">
  <div class="header">
    <span class="emoji">🚨</span>
    <h1>Deadline Missed</h1>
    <p class="subtitle">${date} · 11 PM deadline passed</p>
  </div>

  <div class="stat-row">
    <div class="stat ok">
      <span class="stat-val">${completed}</span>
      <span class="stat-lbl">Completed</span>
    </div>
    <div class="stat danger">
      <span class="stat-val">${missed}</span>
      <span class="stat-lbl">Missed</span>
    </div>
    <div class="stat">
      <span class="stat-val">${pct}%</span>
      <span class="stat-lbl">Done</span>
    </div>
  </div>

  ${data.streak > 0 ? `<div class="streak-lost"><span>💔</span><p>Streak broken after ${data.streak} day${data.streak !== 1 ? 's' : ''}</p></div>` : ''}

  <div class="message-box">
    <p>You missed your 11 PM task deadline today. ${missed} task${missed !== 1 ? 's were' : ' was'} left incomplete. Your streak has been reset to 0. Don't be discouraged — use tomorrow as a fresh start.</p>
  </div>

  <div class="tips">
    <h3>Get back on track</h3>
    <div class="tip"><span class="tip-icon">⏰</span><div class="tip-text">Set an alarm for 9 PM as a checkpoint to review remaining tasks</div></div>
    <div class="tip"><span class="tip-icon">✂️</span><div class="tip-text">Consider reducing tomorrow's task count if today felt overwhelming</div></div>
    <div class="tip"><span class="tip-icon">🌅</span><div class="tip-text">Start your highest-priority tasks in the morning when energy is highest</div></div>
    <div class="tip"><span class="tip-icon">🔄</span><div class="tip-text">Review which tasks are truly important vs. nice-to-have</div></div>
  </div>

  <div class="footer">
    <p>Focus — Daily Productivity · Sent automatically at 11 PM</p>
  </div>
</div>
</body>
</html>
  `;

  MailApp.sendEmail({
    to: email,
    subject: subject,
    htmlBody: htmlBody,
  });
}

// ─────────────────────────────────────────────
// WEEKLY REPORT EMAIL
// ─────────────────────────────────────────────
function sendWeeklyReport(email, data) {
  const rating = data.rating || 'C';
  const rate = data.rate || 0;
  const completed = data.completed || 0;
  const total = data.total || 0;
  const streak = data.streak || 0;
  const longestStreak = data.longestStreak || 0;
  const days = data.days || 7;

  const ratingColors = { A: '#2d6a4f', B: '#2980b9', C: '#e67e22', D: '#c0392b' };
  const ratingBg = { A: 'rgba(45,106,79,0.08)', B: 'rgba(41,128,185,0.08)', C: 'rgba(230,126,34,0.08)', D: 'rgba(192,57,43,0.08)' };
  const ratingMessages = {
    A: 'Outstanding performance! You\'re building rock-solid habits.',
    B: 'Great work this week. A few more consistent days and you\'ll hit A-tier!',
    C: 'Decent effort. Focus on protecting your morning tasks to push higher.',
    D: 'Tough week. Simplify your task list and build momentum with small wins.'
  };

  const subject = `📊 Weekly Focus Report — Rating: ${rating} (${rate}%)`;

  const htmlBody = `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
  body { font-family: -apple-system, 'Helvetica Neue', Arial, sans-serif; background: #f5f3ef; margin: 0; padding: 40px 20px; color: #1a1714; }
  .card { background: white; border-radius: 20px; padding: 40px; max-width: 560px; margin: 0 auto; box-shadow: 0 8px 40px rgba(0,0,0,0.08); }
  .header { text-align: center; margin-bottom: 32px; }
  .emoji { font-size: 52px; display: block; margin-bottom: 12px; }
  h1 { font-size: 28px; font-weight: 700; margin: 0 0 6px; }
  .subtitle { color: #6b6560; font-size: 15px; margin: 0; }
  .rating-box { text-align: center; margin: 28px 0; padding: 32px; background: ${ratingBg[rating]}; border-radius: 20px; border: 1px solid ${ratingColors[rating]}22; }
  .rating-letter { font-size: 80px; font-weight: 900; color: ${ratingColors[rating]}; line-height: 1; display: block; margin-bottom: 10px; }
  .rating-label { font-size: 15px; color: #6b6560; }
  .stat-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 14px; margin: 28px 0; }
  .stat { background: #f8f6f2; border-radius: 14px; padding: 20px 18px; }
  .stat-val { font-size: 28px; font-weight: 800; display: block; margin-bottom: 4px; color: #1a1714; }
  .stat-lbl { font-size: 12px; color: #9e9890; text-transform: uppercase; letter-spacing: 0.06em; font-weight: 600; }
  .message-box { background: #f8f6f2; border-radius: 14px; padding: 20px 24px; margin: 24px 0; }
  .message-box p { margin: 0; font-size: 15px; line-height: 1.6; color: #1a1714; }
  .progress-bar { background: #eee; border-radius: 10px; height: 12px; margin: 10px 0; overflow: hidden; }
  .progress-fill { height: 100%; background: linear-gradient(90deg, ${ratingColors[rating]}, ${ratingColors[rating]}99); border-radius: 10px; width: ${rate}%; }
  .footer { text-align: center; margin-top: 32px; padding-top: 24px; border-top: 1px solid #f0ede8; }
  .footer p { color: #9e9890; font-size: 13px; margin: 4px 0; }
  h2 { font-size: 16px; margin: 0 0 16px; color: #1a1714; }
</style>
</head>
<body>
<div class="card">
  <div class="header">
    <span class="emoji">📊</span>
    <h1>Weekly Report</h1>
    <p class="subtitle">Your Focus performance this week</p>
  </div>

  <div class="rating-box">
    <span class="rating-letter">${rating}</span>
    <div class="progress-bar"><div class="progress-fill"></div></div>
    <p class="rating-label">${rate}% completion rate</p>
  </div>

  <div class="stat-grid">
    <div class="stat">
      <span class="stat-val">${completed}</span>
      <span class="stat-lbl">Tasks Completed</span>
    </div>
    <div class="stat">
      <span class="stat-val">${total - completed}</span>
      <span class="stat-lbl">Tasks Missed</span>
    </div>
    <div class="stat">
      <span class="stat-val">${streak}🔥</span>
      <span class="stat-lbl">Current Streak</span>
    </div>
    <div class="stat">
      <span class="stat-val">${longestStreak}🏆</span>
      <span class="stat-lbl">Best Streak</span>
    </div>
  </div>

  <div class="message-box">
    <h2>Coach's Note</h2>
    <p>${ratingMessages[rating]}</p>
  </div>

  <div class="footer">
    <p>Focus — Daily Productivity Dashboard</p>
    <p>Sent every Sunday · ${new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</p>
  </div>
</div>
</body>
</html>
  `;

  MailApp.sendEmail({
    to: email,
    subject: subject,
    htmlBody: htmlBody,
  });
}

// ─────────────────────────────────────────────
// HELPER
// ─────────────────────────────────────────────
function jsonResponse(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
