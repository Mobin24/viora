# Viora: one health record for life

**The problem:** in Bangladesh most patients arrive with no medical history, so doctors prescribe from today's symptoms alone. Allergies get missed, tests get repeated, and old papers get lost.

Viora gives every patient a lifelong Health ID, created with their NID. Every prescription, lab report and scan, from every doctor and lab, lands in one place. The patient decides who sees it with a one-time code.

This repository is a clickable demo for the eHealth Hackathon BD. It is a React web app that works on mobile and desktop, with three roles: patient, doctor, and hospital/lab.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

The demo deploys to Vercel as-is: `vercel.json` rewrites every route to the SPA.

## Demo accounts

| Role | ID | Password | Who |
|---|---|---|---|
| Patient | `VR-2049-1187` | `patient123` | Rahim Uddin, 58, BP + cholesterol, **penicillin allergy**, manages 3 family members |
| Doctor | `DR-10234` | `doctor123` | Dr. Nusrat Jahan, Medicine, Nodi General Hospital |
| Hospital / lab | `HS-30152` | `hospital123` | Kashful Diagnostics, Mirpur 10 |

**Shortcuts**

- On the login sheet, each role has a **Use demo** button.
- Adding `?demo=patient`, `?demo=doctor` or `?demo=facility` to any URL signs in that account. For example: `http://localhost:5173/share?demo=patient`.
- Each browser tab keeps its own login, so you can open the patient and the doctor side by side.

## Pitch walkthrough (about 5 minutes)

1. **Home feed, no login.** The feed works like LinkedIn and is shared by patients, doctors and hospitals. It shows Bangla discount banners, doctor chamber ads, patient reviews and a map of nearby hospitals. Any action asks you to log in: first choose a role, then enter an ID and password.
2. **Patient (tab 1):** log in as Rahim.
   - **Records:** 47 records since 2017 from many doctors and labs. Open the 2022 prescription: Co-amoxiclav was given despite his penicillin allergy. The app flags the allergy conflict.
   - **Health AI:** shows a plain-language summary with source links, plus blood pressure and LDL trends.
   - **Ask the AI:** try "When did I take Napa?" or "How has my cholesterol changed?"
   - **Add:** scan a paper prescription with **Use sample**. The simulated AI reads the doctor, diagnosis and medicines.
   - **Share:** choose 30 min and tap **Get a code**. You see a 6-digit code (482913 on a fresh demo), a QR code and a 5-minute countdown.
3. **Doctor (tab 2):** log in as Dr. Nusrat.
   - **Patients:** the queue shows Rahim at #9. Tap **Enter**, type the code and the record opens.
   - **Chart:** shows an AI overview (allergy alert, current medicines, what changed since the last visit, key results), the timeline, the medicine history, test trends and Ask AI. Access counts down and locks when it ends.
   - **Prescribe:** add *Amoxicillin* and a red block appears for the penicillin allergy. One tap replaces it with Azithromycin. Then tap **Continue current medicines**, apply the AI hint (statin 10 → 20 mg), then **Preview & send**.
   - Back in tab 1, the patient sees the new prescription and a notification, and **Share** shows the access log. The patient can stop access at any time.
4. **Hospital / lab (tab 3):** log in as Kashful.
   - **Upload:** enter the patient ID. The lab sees only masked initials, picks tests, taps **Fill sample values**, then delivers. The report lands in the patient's record.
   - **Offers:** create a discount package with a live Bangla banner preview, and optionally boost it to nearby areas.
   - **Promote:** shows ad campaigns with reach, clicks and bookings.
5. **Also try:**
   - **Find** (price comparison across labs), doctor and hospital pages (book a serial, follow, review), and **Nearby** (map with open-now and emergency filters).
   - **Register** (NID → phone OTP 123456 → new Health ID with QR), the **Emergency card**, and the Bangla/English toggle.

## How it's built

- React 19, React Router, Vite and Tailwind CSS v4. Maps use Leaflet with OpenStreetMap, and QR codes use `qrcode.react`.
- **Data:** a seeded mock database in `localStorage` (`src/data/seed.js`). Changes sync across tabs. **Me → Reset demo** restores the start state.
- **AI:** `src/lib/ai.js` is a rule-based simulation that runs in the browser. It covers the summaries, question answering and prescription safety checks (allergy classes, dengue + NSAIDs, kidney function, duplicates, interactions). No data leaves the device.
- **Bangla:** full Bangla and English UI, with Bangla digits and dates.

## Notes

- All patients, doctors, hospitals and labs in the demo are **fictional**. Any resemblance to real institutions is unintended.
- Photos are from Pexels; see [CREDITS.md](CREDITS.md). The scanned papers are made for the demo.
- This is a prototype, not a medical device. A real deployment needs a backend, NID/BMDC integration, audit-grade logging and clinical validation of the safety rules.
