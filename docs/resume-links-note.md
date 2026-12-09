Paste this into the "Resume builder and job search tool" chat.

---

My portfolio moved. It is now one site per role, so each resume needs its own link. Please update the three resumes and re-export the PDFs.

1. `Ismail_Gargouri_Resume_Data_Analyst_BI.pdf`
   - It currently shows `ismail-gargouri-portfolio.vercel.app` and has no YouTube link.
   - Replace the portfolio link with `ismail-gargouri.vercel.app/data-analyst`.
   - Add `youtube.com/@ismail.gargouri` to the contact line.

2. `Ismail_Gargouri_Resume_Data_Engineer.pdf`
   - It currently shows `ismail-gargouri-portfolio.vercel.app` and has no YouTube link.
   - Replace the portfolio link with `ismail-gargouri.vercel.app/data-engineer`.
   - Add `youtube.com/@ismail.gargouri` to the contact line.

3. `Ismail_Gargouri_Resume_Football_Data.pdf`
   - It currently shows `ismail-gargouri-portfolio.vercel.app` and already has `youtube.com/@ismail.gargouri`.
   - Replace the portfolio link with `ismail-gargouri.vercel.app/football-data`.
   - Leave the YouTube link as it is.

Keep everything else unchanged. Keep the contact line on two lines.

After exporting, copy the three PDFs to the Desktop with exactly these file names, then I will run these myself in the portfolio repo (you don't need to run them):

```
scripts/sync-resumes.sh
npm run pages
```
