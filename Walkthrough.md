# CalCareers walkthrough
**Development started.** Walkthrough paused by decision. Remaining screens can be reviewed later. Checkmarks below record observed CalCareers screens, not shipped features.
- [x] STD 678 templates, copy, education, employment and completion. PDF review deferred.
- [x] Posting, eligibility choices, job-specific application and required attachments
- [x] Submission confirmation and submitted document links
- [x] Uploaded Documents and Other file picker
- [x] Saved Jobs overview. Active Jobs was empty. CalCareers moves saved postings to Closed Jobs after the filing date passes or the posting closes. Closed Jobs shows job code, title, job type, department, location, filing deadline and Remove. Closure gives no information about application outcome.
- [x] Job Applications — In Progress, Submitted and Archived tabs
- [x] Exam applications — Active and Completed reviewed. Not Submitted tab visible.
- [x] Exam / Assessment Records — Active Eligibility, Expired Eligibility and Exam / Assessment Notifications
- [ ] Saved searches and email alerts

Proposed dashboard behavior: track posting availability separately from application progress. Keep submitted files and confirmation accessible when a posting closes. Offer Find jobs and View applications when active bookmarks are empty.

## Job Applications
CalCareers shows job code, classification, working title, department, final file date and status. Submitted adds application date. In Progress shows Not Submitted. Submitted includes both Submitted and Active. Archive and Unarchive controls are visible. CalCareers retains applications for two years from the last status update and directs questions to the hiring department.
Dashboard test: A closed saved posting can have an Active application under Submitted. Preserve all three facts. Never infer a rejection, review stage or interview. Allow reversible archiving without changing status. Highlight unsubmitted drafts with deadlines.

## Exam applications
Analyst II (EX-4815) can show Eligibility Established under Active while Completed is empty. Show the exact status and classification. The 12 months from last status date applies to application storage. Only schedule expiration reminders from verified eligibility dates.

## Eligibility coach
Use confirmed Active Eligibility dates for reminders. Record list code separately from exam code, list type, department and classification. Check minimum qualifications separately. Expired Eligibility may be empty. For Inactive by request, explain the Activate option. Notifications separates results links from scheduled exams. Allow up to three business days for online results or four to eight weeks for in-person written results before directing users to Contact Us. Never infer rank or score from a result link. Transfer results are under Additional Records.

## First local build • StateHireReady
- Tested in Chromium over localhost: demo dashboard, master experience review, new job, profile change and reload, master isolation, résumé generation, adding an exam, switching to a separate blank workspace and six screens at 375px width.
- Unit tests cover two independent copies and completed months.
- Available for review: printable partial STD 678 worksheet, résumé printing, manual supplemental text, manual submission tracking and eligibility dates. Print output has not been verified against posting rules. The coach uses a fixed prompt and basic wording checks.
- Next modules: guided writing and approval, document library and transcript import, posting analysis, compliance checks, accounts and secure storage. Alerts, archive controls and interview preparation remain planned. No automatic submission.

## Employment coach update
Three modes for duties and leaving reasons. Local templates match five job families with generic fallback. A selected statement remains available after reload. Draft suggestions require approval. Undo is available while the confirmation is visible. Browser spellcheck depends on device settings. Generative AI is pending.
Chromium smoke and mobile coaching checks passed. Run python coaching.py alongside the existing test procedure. Four Node tests passed.

## Guided job workspace
Approved direction: read job sources once for the worksheet, each employer, résumé and writing tasks. Check dates, eligibility, limits and formatting for all writing modes. Verify employer rules first. Keep uncertain statements visible for human review.
Implemented: separate task views, link and PDF import, matching terms and suggested sentence order, manual source confirmation, job-specific writing tools, live counts, per-answer counts, course selection, date checks, PDF inspection, Word export and locked submission records. Device drafting requires an available browser model. Template fallback is deterministic.
Still open: reliable automatic extraction of all prompts and employer formatting rules, OCR, verification of all forms and documents, full AI integration, history library, secure accounts, persistent reminders. No automatic CalCareers submission.
