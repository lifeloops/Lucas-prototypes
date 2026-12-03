/* Lucas portal v9 · when the portal is open as a shared claude.ai page.
   - Comment: opens claude.ai's own comment box on the screen being viewed, so the team can leave feedback.
     Shown only where the page may offer it (the artifact declares comments, composer only); nothing is posted by the page.
   - Print: claude.ai pages can't open the print dialog, so the certification record's print button is hidden there. */
(async () => {
  if (window.self !== window.top) {
    const p = document.getElementById('recordPrint'), hint = document.querySelector('.record-bar .muted');
    if (p) p.hidden = true;
    if (hint) hint.textContent = 'Printing works when the portal is opened on its own, outside claude.ai.';
  }
  const btn = document.getElementById('feedbackBtn');
  if (!btn || !window.claude || typeof window.claude.use !== 'function') return;
  let comments = null;
  try { comments = await window.claude.use('comments'); } catch (e) { comments = null; }
  if (!comments) return;
  btn.hidden = false;
  const OFF = ['unavailable', 'forbidden', 'not_granted', 'capability_disabled', 'capability_removed'];
  btn.addEventListener('click', async () => {
    const target = document.querySelector('#views .view') || document.getElementById('views');
    try { await comments.openComposer({ element: target }); }
    catch (e) { if (OFF.includes(e && e.code)) btn.hidden = true; }
  });
})();
