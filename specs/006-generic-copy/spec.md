# 006 · Generic copy, resume, demo buttons, layout polish · Spec

Approved by the user on 2026-12-01 (the session prompt is the spec). Phase 1 ships as v1.3.0, phase 2 as v1.3.1.

## 1. Requirements

### Copy (content/ only, exact text unless an auditor finds it wrong)

- REQ-COPY-001 `site.hero`: lead "I engineer distributed systems designed to stay correct"; phrases "under concurrent load." /
  "when a message arrives twice." / "when a dependency goes down." / "under partial failure."; srSentence "I engineer distributed
  systems designed to stay correct under partial failure."; support as given by the user.
- REQ-COPY-002 `profile.headline` "Full stack Java engineer · distributed systems and resilient backends"; `profile.summary` as given;
  bio paragraphs kept, "payment" removed only where it is not about the current role.
- REQ-COPY-003 footer identity "Full stack Java engineer. Distributed systems, concurrency and failure recovery."; sections
  `selected` "Projects", `capabilities` "Skills" with the given intros; contact body as given (heading kept).
- REQ-COPY-004 No copy SHALL claim production scale, hosting, "senior", or a number without its source. technical-auditor and
  finance-auditor check the copy diff once.

### Home order

- REQ-HOME-201 Home SHALL show, in order: hero, technology strip, Projects, Experience, Skills, the invariant field, then Contact.
  "Engineering decisions" SHALL move to About, under Skills (same component data).

### Demo button

- REQ-PROJ-201 `/projects/settlement-lab` and `/projects/payflow` SHALL show a primary "Run the demo" link near the top that goes
  to that project's simulation board. The boards live on `/projects`, so the link targets `/projects#demo-<id>` (one anchor per
  board, because one page cannot hold two `id="demo"`). It works without JS; with JS, focus moves to the board's heading.
  The page keeps saying the board is a simplified model in the browser.

### Resume

- REQ-RES-001 The resume SHALL be served at `/resume/Siddhesh-Fulawade-Resume.pdf`, linked as "Download resume (PDF, 220 KB)" with
  the `download` attribute in the Home hero and the footer, not in the main nav. The smoke test checks 200 `application/pdf`.
- REQ-RES-002 `_headers` SHALL send `X-Robots-Tag: noindex` and `Cache-Control: public, max-age=3600` for `/resume/*`.

### Email

- REQ-MAIL-001 Keep hello@siddheshfulawade.com; the user runs Cloudflare Email Routing. No code change.

## 2. Tasks (phase 1 → v1.3.0)

- [x] T1 [content] Copy changes REQ-COPY-001 to 003; auditors once (REQ-COPY-004).
- [x] T2 [web] Home order and Decisions on About (REQ-HOME-201); unit tests and e2e smoke updated.
- [x] T3 [web] "Run the demo" links and board anchors (REQ-PROJ-201).
- [x] T4 [web] Resume download, `_headers` rule, smoke test (REQ-RES-001, 002). The PDF itself is held back: technical-auditor
      found wrong claims in it (.cache/accuracy/006-technical.md R1 to R10); the links appear once `profile.resume` is set.
      2 Dec: the user approved publishing this exact PDF as it is, over findings R1 to R10 (including the employer throughput
      figure, and the phone number and personal email in the PDF). Published in v1.3.1.
- [x] T5 [docs] Email: no change (REQ-MAIL-001).
- [x] T6 [release] PR, ui-reviewer once, /release v1.3.0, production check.

## 3. Tasks (phase 2 → v1.3.1, branch feature/006-layout-polish)

- [x] T7 [web] First screen "at a glance" (content/ data only).
- [x] T8 [web] Long model notes collapse into native `<details>`; text unchanged and prerendered.
- [x] T9 [web] Settlement Lab board grid without empty space; spacing pass with design tokens; CLS ≤ 0.05.
- [x] T10 [web] Rising Star Award, **text only** (user, 2 Dec): no image, thumbnail or `<dialog>`, no file from `.cache/award/`.
      Experience (ReBIT recognition): "Rising Star Award, ReBIT, September 2025, in recognition of performance and commitment."
      Home experience summary: `homeRecognition` "Rising Star Award, September 2025" (no employer name).
- [x] T11 [web] Award thumbnail and native `<dialog>` lightbox (certificate + ceremony photo) on Home and Experience
      (user, 2 Dec: HR encourages sharing, the ReBIT logo is fine on the image). Replaces `homeRecognition` with `award`.
- [x] T12 [web] Resume at a dated file name with a 301 from the old path; a new dated name on every swap (user, 2 Dec).
