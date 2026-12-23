# Viora

A patient-history platform for Bangladesh, as a front-end demo. The patient gives a one-time code, the doctor sees the full history, then prescribes with allergy and medicine checks.

All people, hospitals, prices and records are fictional. Nothing is connected to a government, NID, SMS or payment service.

## Run

```
npm install
npm run dev
```

Open http://localhost:5173.

## Demo logins

| Role | ID | Password |
|---|---|---|
| Patient | VR-2049-1187 | patient123 |
| Doctor | DR-10234 | doctor123 |
| Hospital or lab | HS-30152 | hospital123 |
| Doctor's assistant | AS-10234 | assistant123 |
| Admin (at `/admin`) | AD-10001 | admin123 |

Each browser tab keeps its own login, so open one tab per role. "Me" has a button that resets the demo data.

## What is simulated

- Data lives in this browser's localStorage. There is no server.
- SMS codes appear on screen in a "Demo phone" message.
- Viora Assistant and the summaries follow written rules. They use no AI service.
- Paper scanning works for the four sample papers only.
- The FHIR R4 download is a sample export and has not been validated against an official profile.
- QR codes contain the address of the page you opened. A phone can open them only if it can reach that address.

Photo credits are in [CREDITS.md](CREDITS.md).
