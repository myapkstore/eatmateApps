EatMate UI pieces: bottom nav + smaller buttons
================================================
1) BottomNav.tsx + bottom-nav.css
   - Copy both into your project. Import the CSS once (for example in main.tsx):  import './bottom-nav.css'
   - Use it:  <BottomNav active={tab} onChange={setTab} />
   - Delete the old nav component/CSS (the orange pill bar) so only this one is shown.
   - Badge on More:  pass tabs={[...DEFAULT_TABS.slice(0,4), { ...DEFAULT_TABS[4], badge: unread }]}

2) schedule-buttons.css
   - Import it, then give your "Set Limit" button the class  btn-set-limit
     and your "Close Date" button the class  btn-close-date.
     Wrap the two buttons in <div className="schedule-actions">.
   - To change the size, edit height / font-size in that file.

No packages needed (icons are built in).
