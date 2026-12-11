# Module 27: Professional Practice

> **Slides:** [lecture deck](../../slides/27-professional-practice/index.html), with animated visualizations and demos
> **Replaces / compresses:** the professional-issues and ethics course, the "software process" lectures of a software engineering course, and the career knowledge students usually pick up from internships.
> **Time:** ~1 week (2 lectures; the lab slot is used for capstone demos and postmortems)
> **Prerequisites:** all previous modules; P3 near completion

## Why this matters

Technical skill gets you hired. What gets you trusted with bigger problems is how you work: whether your estimates hold, whether people know what you're doing, whether you finish things, whether you raise problems early, and whether you take responsibility when something you shipped breaks. In an AI-assisted world this matters even more, because when anyone can produce code quickly, **judgment, ownership, and communication** are what distinguish engineers.

This module describes what's expected of an entry-level professional software engineer (Amazon's new-grad SDE level, Meta E3, or Google L3, as rough equivalents; SDE means software development engineer, and the number is the company's seniority level), how teams actually run, how on-call and incidents work, the ethical and legal questions raised by AI-generated code, and how to grow from entry level to independent engineer.

## Learning objectives

After this module, students can:

- **Describe** the expectations for an entry-level engineer in scope, independence, and impact, and how growth to the next level is assessed.
- **Break down and estimate** a task, communicate uncertainty, and re-plan when estimates slip.
- **Communicate** effectively in status updates, pull request descriptions, code review comments, and escalations.
- **Participate** in on-call: respond to a page, mitigate before root-causing, communicate during an incident, and write a blameless postmortem.
- **Analyze** ethical, privacy, and accessibility implications of a feature.
- **Explain** licensing, IP, and confidentiality issues with AI-generated code and with using AI tools at work.
- **Operate** a personal AI-assisted workflow that's responsible and auditable.
- **Plan** their own continued learning and career growth.

## Core concepts

**Key terms used in this module:**

- **Ticket / backlog:** a ticket is a written work item (a bug, a feature, a task). The backlog is the prioritized list of tickets not yet done.
- **Pull request (PR):** a proposed code change submitted for teammates to review before it is merged into the main code.
- **CI:** continuous integration, a server that automatically builds and tests every change.
- **Deploy / staging / production:** deploying is releasing code to run for real. Staging is a safe copy of the system used for rehearsal. Production is the live system real users depend on.
- **Runbook:** a step-by-step guide for handling a known problem.
- **Rollback / feature flag:** a rollback undoes the last release. A feature flag is a switch that turns a feature on or off without a new release.
- **Page / on-call:** a page is an urgent alert sent to a person's phone. On-call means being the engineer who must respond to pages during your assigned shift.

### 1. What an entry-level engineer is expected to do

Leveling guides differ by company, but they converge on similar expectations for a new-grad engineer:

| Dimension | Entry level (new grad) | Next level (independent engineer) |
|---|---|---|
| **Scope** | Well-defined tasks and small features within one component | Whole features or small services, including ambiguous ones |
| **Independence** | Completes tasks with guidance on approach; asks for help effectively | Determines the approach independently; needs guidance only on large ambiguity |
| **Design** | Implements designs; contributes to design discussions; writes small design docs | Writes design docs for features; reviews others' designs |
| **Quality** | Writes tested, reviewed, maintainable changes; follows team practices | Raises the team's quality bar; improves practices |
| **Operations** | Joins on-call; resolves common issues using runbooks; escalates appropriately | Handles most incidents; improves runbooks and alarms |
| **Collaboration** | Communicates status clearly; gives and receives code review well | Mentors interns and new hires; coordinates with adjacent teams |

**What gets new-grad engineers promoted:** reliable delivery (doing what you said, when you said), increasing scope over time, being someone others can depend on in operations, and visible good judgment. **What holds them back:** going silent when stuck, not testing, needing the same feedback repeatedly, and waiting to be told what to do next.

**In an AI-assisted team specifically:** you'll be judged on the *outcomes* of the code you ship, not on who or what typed it. Engineers who ship large volumes of unreviewed AI code that breaks get a reputation fast. So do engineers who use AI to ship more *verified* work.

### 2. How work flows on a team

A typical cycle:

1. **Planning.** Work is tracked as tickets or tasks in a backlog. Teams plan in sprints (fixed work periods, often 2 weeks) or with a continuous kanban flow (a board of columns such as To do, Doing, Done, where work is pulled as capacity frees up).
2. **Task breakdown.** Large items are split into tasks of roughly 1–3 days, each with clear acceptance criteria (the checkable conditions that make the task count as done; Module 02).
3. **Design**, if the work warrants it (Module 25).
4. **Implementation** with AI assistance, in small pull requests (Module 17: aim for changes under about 400 lines that a reviewer can actually review).
5. **Review, CI, merge, deploy** (Modules 17, 20).
6. **Verify in production:** check the dashboards, watch the metrics, confirm the feature works.
7. **Standups and status updates:** a standup is a brief daily sync on progress and blockers.
8. **Retrospectives:** the team reflects on what to change.

**Ownership** means caring about the outcome, not just the task: the feature works for users, it's monitored, it's documented, and if it breaks at 2 a.m., you'll know how to fix it. "My PR got merged" is not done. "Users can do X, and we can see that they can" is done.

### 3. Estimation and planning

Estimates are communication tools, not promises. They're how a team decides what to do. Practical method:

1. **Break the work down** until each piece is something you've done before or can reason about (half a day to 2 days).
2. **Estimate each piece** and add them up. Include testing, review cycles, deployment, and documentation. These are commonly forgotten and are often 30–50% of the work.
3. **Identify unknowns** and either **timebox a spike** (a spike is a short experiment to learn something; timeboxing means capping its time in advance; for example, "1 day to prototype the payment integration") or give a range.
4. **Give ranges with confidence:** "3–5 days; most likely 4. The risk is the migration (changing the database's structure or moving data), which I'll know more about by Wednesday."
5. **Re-estimate as you learn, and communicate slips early.** A heads-up on day 2 that a 5-day task is now 8 days is useful. Discovering it on day 5 is not.

AI tools change estimates in uneven ways. Boilerplate and well-trodden features go much faster. Ambiguous requirements, debugging subtle issues, integrating with unfamiliar systems, and getting changes reviewed and deployed don't speed up nearly as much. Estimate the *verification* work honestly, because that's where the time goes now.

### 4. Communication

**Status updates.** State what's done, what's next, any blockers, and any risk to dates:
> *Booking API: idempotency (safe to repeat) done and deployed to staging. Next: load test (Thu). Risk: Postgres (the database) lock contention (requests waiting on each other for the same rows) at > 30 bookings/s on one event; investigating with a queue-based alternative. Will update Friday.*

**Pull request descriptions.** Cover what and why, how it was tested, risks, rollout and rollback, and screenshots for UI (user interface) changes. For AI-assisted changes, note what was generated and what you verified, where your team's norms call for that.

**Asking for help well.** Describe what you're trying to do, what you tried, what happened, and what you think is going on. A rule of thumb for new engineers: try for 30–60 minutes on your own (including with AI help), then ask. Don't stay stuck for a day. Don't ask before you've tried anything.

**Escalation** isn't failure. If a deadline is at risk, a design has a serious flaw, or you've found a security issue, tell the person who needs to know *now*, with facts and options.

**Disagreeing.** Use data and specifics, aim at the idea rather than the person, and commit to the decision once it's made ("disagree and commit") unless it's an ethical or safety issue.

**Writing for busy readers.** Put the conclusion first, make it skimmable, and make the ask explicit.

### 5. On-call and incidents

Most product teams run an on-call rotation. As a new engineer you'll typically shadow first, then join the rotation with an experienced secondary (a backup on-call engineer).

**When you're paged:**

1. **Acknowledge** the page so others know someone's on it.
2. **Assess impact:** who's affected and how badly? This sets the severity (the incident's seriousness level, which decides who is pulled in).
3. **Mitigate first, root-cause later** (the root cause is the underlying reason it broke). Roll back the last deploy, flip the feature flag off, scale up (add capacity), fail over (switch to a standby copy). Restoring service matters more than understanding why it broke. The most common mitigation is rolling back a recent change, so always check "what changed?"
4. **Communicate:** post in the incident channel with what you know, what you're doing, and when you'll update next. Pull in help early. Paging a secondary for a high-severity incident is expected, not embarrassing.
5. **Use runbooks** (Module 19). If the runbook is wrong, note it and fix it afterwards.
6. **Hand off cleanly** if the incident outlasts your shift.

**Blameless postmortems.** After significant incidents, write a document covering the timeline, impact, root cause(s), contributing factors, what went well, what went poorly, and **action items with owners and dates**. Blameless means focusing on the *system* that allowed the error, not on the individual who made it. "The deploy pipeline had no canary stage (a first release to a small share of users)" rather than "Alex deployed bad code." People hide mistakes when they're blamed, and hidden mistakes recur.

**AI in incidents.** AI tools can help with reading logs, summarizing timelines, and suggesting hypotheses. But don't let an agent run mitigation commands against production unsupervised, and verify every hypothesis against data.

### 6. Ethics and responsibility

Software affects people who never see the code. Questions to ask about any feature:

- **Who could be harmed?** Think beyond the primary user: people whose data is processed, people excluded by the design, and people affected by automated decisions.
- **Privacy:** collect the minimum data you need, keep it only as long as necessary, restrict access, and know which laws apply (for example GDPR in the EU and CCPA in California, both general privacy laws, and sector rules like HIPAA for health data or FERPA for student records).
- **Fairness:** automated decisions (especially ones using ML, machine learning, or LLMs, large language models) can encode bias. Evaluate outcomes across groups when the decisions matter (hiring, lending, moderation, pricing).
- **Accessibility:** software must work for people with disabilities. Follow WCAG (Web Content Accessibility Guidelines): semantic HTML (page markup that says what each part is, so screen readers can interpret it), keyboard navigation, alt text (a text description of an image), sufficient contrast. It's often legally required, and it's always right.
- **Security as an obligation:** shipping known vulnerabilities puts users at risk. Report and fix them; don't hide them.
- **Dark patterns:** design that tricks users (hidden fees revealed at checkout, cancel flows designed to be impossible) is a choice engineers can push back on.
- **Speaking up:** professional codes (the ACM Code of Ethics, for example) expect engineers to raise concerns about harmful systems. Know your company's channels for doing so.

### 7. AI-generated code: licensing, IP, and confidentiality

Using AI at work raises legal and policy questions you're responsible for understanding. **Always follow your employer's policy,** which takes precedence over everything below. This isn't legal advice, just the issues you need to recognize.

- **Training-data regurgitation.** Models sometimes reproduce code from their training data verbatim, including code under licenses like the GPL (a license that requires sharing derived code) that impose obligations. A license is the legal permission, with conditions, that lets you use someone's code. Watch for large, distinctive blocks of code (especially with someone else's comments or copyright headers). Some tools offer duplicate-detection filters, and license scanners in CI can help.
- **Open-source licenses.** Know the families: **permissive** (MIT, BSD, Apache-2.0: keep the notices; Apache also includes a patent grant) and **copyleft** (GPL, AGPL: distributing derived works, or for AGPL serving them over a network, can require releasing your source code under the same license). A patent grant is a promise not to sue you over patents covering the code. Adding a dependency means accepting its license. Check it.
- **Copyright of AI output.** The law is unsettled and varies by country. In some jurisdictions, purely AI-generated material may not be copyrightable. Companies manage this through policy, so follow yours.
- **Confidentiality.** Pasting proprietary code, customer data, or secrets into an external AI service can violate your employer's policies, customer contracts, and privacy law. Use only approved tools and configurations. This is one reason companies run models internally or contract with providers under specific data terms, and why the local models in this course are valuable.
- **Model and tool licenses.** Open-weight models (models whose trained numbers are published for download) have their own licenses. Some restrict commercial use or use above a certain scale. Check before building a product on one.
- **Attribution and disclosure.** Follow your team's norms on noting AI assistance in commits or PRs. Regardless of disclosure, **you are the author of record and fully accountable for what you submit.**
- **Agent safety in workplace environments.** Agents that run commands can delete data, push to shared branches (parallel lines of development in git), or touch production. Use least-privilege credentials (only the access the task needs), sandboxes (isolated environments where mistakes can't spread), and approval modes (the agent asks before each action) (see [setup](../../setup/)), the same way the course has from Module 00.

### 8. Your AI-assisted workflow, professionally

A sustainable personal workflow that combines everything in this course:

1. **Understand** the task. Clarify the requirements and write acceptance criteria.
2. **Plan.** Write a short design note or task breakdown, and identify the risky parts.
3. **Delegate** in small, verifiable slices with good context (Modules 02, 03).
4. **Review** every diff as if a stranger wrote it (Module 17).
5. **Verify** with tests, measurements, and the review checklists (Modules 05, 21).
6. **Integrate** through CI, review, and staged deployment (Module 20).
7. **Observe** in production (Module 19).
8. **Reflect:** what did the AI get wrong? Update your prompts, your checklists, and the team's guidance files (such as an agent instructions file in the repo, a text file telling AI agents the project's conventions).

Keep your own fundamentals sharp. Do some closed-AI practice regularly: read code without assistance, estimate without assistance, debug by reasoning. The value you add depends on judgment that the AI can't supply.

### 9. Growing your career

- **The first 90 days of a job:** learn the system (read the design docs, the runbooks, and the recent postmortems), ship small changes early, find out how your work is evaluated, and build relationships with your teammates and on-call buddies.
- **Find a mentor**, have regular 1:1s (private one-on-one meetings) with your manager, and ask directly: "What would it take for me to operate at the next level?"
- **Keep a brag document** (a private running log): a running list of what you shipped, the impact, problems you solved, and help you gave. It makes promotion and performance discussions concrete and is easy to forget to maintain.
- **Breadth then depth:** this course gives breadth. In your first years, go deep in at least one area (a domain, a system, a discipline like reliability or security).
- **Keep learning as tools change:** the specific AI tools you use will change many times in your career. The fundamentals in this course (how systems behave, how to verify, how to design for failure) change slowly. Invest accordingly.
- **Interviewing:** expect coding rounds (increasingly including reading, debugging, and extending existing code, sometimes with AI allowed), system design at new-grad depth (Module 25), and behavioral questions. Prepare for behavioral rounds with stories in situation–task–action–result form (context, your job, what you did, the outcome) from your projects, especially the P3 postmortem.

## What we skip (and why)

- **Detailed process methodologies** (Scrum, a popular workflow built around sprints, and its certifications; SAFe, a framework for large organizations; and similar). Teams adapt process to themselves, so you'll learn your team's flavor on the job.
- **Management and leadership tracks.** These come later in a career.
- **Legal detail.** Recognize the issues and involve your company's legal and policy teams. Engineers aren't expected to resolve licensing law themselves.
- **Company-specific leveling rubrics.** They change and are often internal. The table above captures the common shape.

## How AI gets this wrong

| Failure mode | Example | What to do |
|---|---|---|
| Overconfident estimates | "This feature will take 2 hours" for work that needs migrations, review, and rollout | Estimate yourself; include verification and deployment. |
| Bland, generic communication | AI-written status updates that say nothing specific ("Making good progress on various items") | Use AI to tighten your writing, but supply the specifics: numbers, dates, risks. |
| Unattributed or regurgitated code | Large verbatim blocks, sometimes with someone else's license header | Scan for licenses; rewrite or replace suspicious blocks; follow policy. |
| Legal and policy hallucination | Confident claims about licenses or regulations that are wrong | Check primary sources; consult your company's legal and policy resources. |
| Unsafe operational suggestions | Suggesting `DROP TABLE` (delete a database table) or force-pushes (overwriting shared git history) as fixes during an incident | Never run destructive commands suggested by AI without understanding them and getting approval. |
| Blameful postmortem drafts | "The engineer failed to test properly" | Rewrite in terms of system factors and missing safeguards. |

## Labs (open-source LLM)

### Lab 27.1: P3 postmortem and retrospective

- **Goal:** practice blameless incident analysis on a real failure from your capstone.
- **Setup:** your P3 failure-injection results, logs, and metrics; a local model.
- **Steps:**
  1. Choose the most significant failure you encountered (or injected) in P3.
  2. Build the timeline from logs (the program's written record of events), metrics (numeric measurements over time), and git history yourself. Optionally, ask the local model to summarize the logs, then verify each line of its summary against the raw logs and note any errors.
  3. Write the postmortem: summary, impact, timeline, root causes and contributing factors (use "5 whys", asking "why?" repeatedly to dig past the surface cause), what went well, what went poorly, and action items with owners.
  4. Ask the model to critique your postmortem for blame language and missing action items. Evaluate its suggestions.
  5. Run a 30-minute team retrospective: keep / change / try.
- **Deliverable:** the postmortem (part of P3's final submission) and retrospective notes.

### Lab 27.2: Estimation calibration

- **Goal:** measure your own estimation accuracy.
- **Steps:**
  1. Go back to the estimates you made at P3 kickoff (your design doc's task breakdown). Compare them with actual time spent, from your commit history and AI log.
  2. Compute your ratio of actual to estimated time per task. Which kinds of tasks did you underestimate? Was it AI-assisted coding, debugging, integration, or review?
  3. Write three rules you'll apply to future estimates.
- **Deliverable:** a calibration table and your rules.

### Lab 27.3: License and policy audit

- **Goal:** check a codebase for licensing and confidentiality issues.
- **Steps:**
  1. Run a license scanner on your P3 dependencies (the outside libraries your project uses; for example `pip-licenses` for Python or `license-checker` for Node, tools that print each library's license). List each license family.
  2. Pick three substantial AI-generated functions from your project. Search for distinctive lines on public code search to check for verbatim reproduction.
  3. Review your AI logs: did you ever paste secrets, credentials, or personal data into a tool? Check the git history for committed secrets with a scanner (for example `gitleaks`, a tool that searches git history for accidentally saved passwords and keys).
  4. Write a one-page "AI use policy" for your hypothetical team that covers approved tools, data handling, review requirements, attribution, and agent permissions.
- **Deliverable:** the audit results and the policy.

## Review checklist

Before declaring any piece of work "done":

- [ ] Do the acceptance criteria pass, and did I verify that myself?
- [ ] Is it tested, reviewed, deployed, and observed in production?
- [ ] Are docs, runbooks, and dashboards updated?
- [ ] Do the people who need to know about it know?
- [ ] Have I checked licenses for new dependencies and any suspicious AI-generated blocks?
- [ ] Did any confidential data go into a tool that wasn't approved for it?
- [ ] Have I considered privacy, accessibility, and potential harms?
- [ ] If this breaks tonight, could the on-call engineer handle it?

## Exercises

1. Rewrite this status update to be useful: "Still working on the booking thing. Ran into some issues but making progress. Should be done soon."
2. You estimated 4 days for a task. On day 2, you discover the database migration is much harder than expected and will likely take 4 more days by itself. Write the message you send, and to whom.
3. Rewrite this postmortem sentence blamelessly, and propose two action items: "Priya ran the migration script against production instead of staging, which deleted the bookings table."
4. You're paged at 2 a.m.: error rate (share of requests failing) at 40% on checkout. A deploy went out at 1:45 a.m. List your first five actions, in order.
5. An AI assistant generated a 200-line function that includes the comment `// Copyright (c) 2019 SomeCompany. Licensed under GPL-3.0`. What do you do?
6. A product manager asks you to add a "countdown timer" that resets every time a user visits, to create urgency for ticket purchases. What concerns do you raise, and how?
7. Break down "add a waitlist to the ticketing service" into tasks with estimates and identify the riskiest one. What spike would you run first?
8. ★ Write a one-page self-assessment of your work in this course against the entry-level expectations table. For each dimension, give evidence from your projects, and identify the two dimensions you most need to develop.

## Key takeaways

- At entry level, you're trusted for reliable delivery of well-defined work, clear communication, and good judgment about when to ask for help. Growth means taking on more ambiguity and more scope.
- You own the outcome, not just the code. "Done" means working, verified, and observable in production.
- Estimates are communication. Use ranges, include verification and deployment time, and report slips early.
- On-call: acknowledge, assess, mitigate first, communicate, and write blameless postmortems with real action items.
- Ethics, privacy, accessibility, and security are part of the job, not extras.
- With AI tools, you're accountable for every line. Respect licenses, confidentiality, and your employer's policies, and keep agents on a short leash.
- Tools change fast. Judgment, fundamentals, and verification habits last a career.

## Further reading

- Tanya Reilly, *The Staff Engineer's Path* (O'Reilly, 2022). Useful long before staff level, for understanding where a career goes.
- Gergely Orosz, *The Software Engineer's Guidebook* (2023). Expectations at each level, written from industry experience.
- Betsy Beyer et al., *Site Reliability Engineering* (Google), chapters 11–15 on on-call, incident response, and postmortem culture. Free online at [sre.google](https://sre.google/books/).
- [ACM Code of Ethics and Professional Conduct](https://www.acm.org/code-of-ethics).
- [Choose a License](https://choosealicense.com/) and the [SPDX license list](https://spdx.org/licenses/).
- W3C, [Web Content Accessibility Guidelines (WCAG) overview](https://www.w3.org/WAI/standards-guidelines/wcag/).
