# Fix "This site can't be reached" when using the app on your phone

When you **scan the Expo QR code**, the app on your phone must reach your **backend** at `http://YOUR_PC_IP:3000`. If you see "This site can't be reached" or "Network request failed", follow these steps.

## 1. Scan with Expo Go (not the browser)

- Install **Expo Go** on your phone from the App Store / Play Store.
- In the same terminal where you ran `npx expo start`, **scan the QR code with the Expo Go app** (camera or “Scan QR code” inside Expo Go).
- Do **not** open the QR link in Chrome/Safari — that URL is for Expo Go only.

## 2. Use the same Wi‑Fi

- Your **phone** and the **computer** running the backend must be on the **same Wi‑Fi network**.
- If the phone is on mobile data or another Wi‑Fi, it cannot reach your PC’s IP (e.g. `192.168.1.20`).

## 3. Use your PC’s correct IP in .env

- In the project folder, open **`.env`** and set:
  - `EXPO_PUBLIC_API_BASE_URL=http://YOUR_PC_IP:3000/api`
  - `EXPO_PUBLIC_SOCKET_URL=http://YOUR_PC_IP:3000`
- Example (if your IP is 192.168.1.20):
  ```
  EXPO_PUBLIC_API_BASE_URL=http://192.168.1.20:3000/api
  EXPO_PUBLIC_SOCKET_URL=http://192.168.1.20:3000
  ```
- To find your IP on Windows: open Command Prompt and run **`ipconfig`**, then look at **IPv4 Address** under your Wi‑Fi adapter.

## 4. Allow the backend through Windows Firewall

If the IP and Wi‑Fi are correct but the app still can’t connect, Windows Firewall may be blocking port 3000.

**One-time: allow Node through firewall**

1. When you run the backend (`npm start`), if Windows shows a **“Windows Security Alert”** asking to allow Node.js or “Private networks”, click **Allow access**.
2. If you didn’t see that (or blocked it before), add a rule manually:
   - Press **Win + R**, type **`wf.msc`**, Enter.
   - Click **“Inbound Rules”** → **“New Rule…”**.
   - Choose **Port** → Next → **TCP**, **Specific local ports**: **3000** → Next.
   - **Allow the connection** → Next → check **Private** (and **Domain** if you use it) → Next.
   - Name: **“Node backend 3000”** → Finish.

Then restart the backend and try the app again.

## 5. Restart Expo after changing .env

- After any change to **`.env`**, stop Expo (**Ctrl+C**) and run **`npx expo start`** again.
- Then scan the new QR code with Expo Go.

## Quick checklist

- [ ] Backend is running (`npm start` in NeighbourBetBE-main).
- [ ] Phone and PC on the **same Wi‑Fi**.
- [ ] **.env** has `EXPO_PUBLIC_API_BASE_URL=http://YOUR_PC_IP:3000/api` (correct IP).
- [ ] Expo restarted after editing .env.
- [ ] Opened the project in **Expo Go** (not in the browser).
- [ ] If still failing: **Windows Firewall** allows TCP port 3000 (inbound) for Private networks.
