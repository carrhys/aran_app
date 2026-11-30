# ARAN Round 2

ARAN helps people in India respond to suspected scams. Describe what happened by voice or text, review what ARAN understood, and get next steps. The practice scenario walks through a fictional UPI fraud and produces a downloadable summary.

## Run with Docker

From this directory, run:

```sh
docker compose up --build --wait
```

Open [localhost:3000](http://localhost:3000). The `docker-compose.yml` file serves the checked-in UI from `public/aran.html` and checks that the app responds on port 3000. Stop it with `docker compose down`. The first build requires access to the Node image and npm registry. The demo requires no API key, account, or `.env` file.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm ci
npm run build
npm start
```

Open [localhost:3000](http://localhost:3000). Run `npm test` for the automated checks. Copy `.env.example` to `.env` if you want to override the default port outside Docker. The earlier React prototype remains available at `/react` and through `npm run dev`.

For local UI edits, you can set `ARAN_UI_FILE` in `.env` to an absolute path to a trusted HTML file. This override is served on loopback. Docker always uses the checked-in `public/aran.html`.

## Vercel hosting

The `aran-round-2` Vercel project uses `main` as its production branch when connected to `carrhys/aran_app`. The checked-in `vercel.json` publishes the same `public/aran.html` as Docker. It also publishes the single PDF under `output/pdf/` and the single MP4 under `output/submission/` at `/pitch.pdf` and `/demo.mp4`. Run `node scripts/build-vercel.mjs` to generate the static deployment locally. Commit a replacement artifact when updating either file, including removal of the previous version if the filename changes.

## Try the journey

### With a microphone

Open localhost or HTTPS in a browser that supports speech recognition. Choose English, Hindi, or Tamil, then select **Tell us what happened** and use the microphone. Try a fictional story about someone pretending to be from your bank and asking for a UPI payment. Each text field also has its own microphone, including the suspicious number, link or username, the amount, and the corrected story. Check the captured text before using it. The microphone and read-aloud depend on browser support.

### Without a microphone

Open **Try a practice example** and select **Play the example**. On the next screen, change ₹750 to ₹500. Answer **Yes** for money sent and **No** for the other two questions. Review the urgent actions, then view and download the summary. A real incident can also be entered by typing. **Try a scam call** lets users practise responding to a suspicious caller.

## Privacy and reporting

- Triage runs in the browser using rules. The main UI uses tab session storage so the draft can survive a refresh. Use **Clear** to remove it. The app has no analytics, database, or incident upload endpoint. Copying or downloading creates a separate copy on the device.
- The browser may send audio to its own speech service when the user chooses the microphone. Voice input and read-aloud depend on browser and device support. See [Web Speech API documentation](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API).
- The prototype exports plain text. Leave out passwords, one-time codes, PINs, and account numbers, and review the summary before sharing. Google Fonts and Three.js are optional visual assets, with a system font and simple orb as fallbacks.
- Financial fraud in India can be reported by calling **1930** and following the instructions at the [National Cyber Crime Reporting Portal](https://cybercrime.gov.in/). ARAN prepares guidance and a summary. Filing happens through official channels. See the [Government of India reporting guidance](https://www.pib.gov.in/PressReleaseIframePage.aspx?PRID=2307871&lang=2&reg=48).
