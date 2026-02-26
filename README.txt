MCN Bakery Orders

What you get
- Venue PIN login
- Thursday order builder with sticky basket
- Cutoff lockout: Wednesday 14:00 UK time
- Order history
- Bakery board: totals and by venue

Setup
1) Install
npm install

2) Add Firebase web config
Copy .env.example to .env.local
Fill the VITE_ keys from Firebase project settings.

3) Seed Firestore
- Create a Firebase project
- Enable Firestore
- In Firebase console, create a service account key
- Save it as serviceAccountKey.json in the project root
- Edit seedData.json pins and venue names if needed
npm run seed

4) Run
npm run dev

Default PINs
- The Parlour 1111
- The Gib 2222
- Marshall Meadows 3333
- Shotton Grange 4444
- Bakery admin 9999

Notes
- Option A build. Pins are stored in Firestore in plain text.
- You should change all pins after first seed.
