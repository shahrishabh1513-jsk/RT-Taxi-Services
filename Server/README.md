# RT Taxi Services • Vadodara

A rider, driver and dispatch website for Vadodara and seven nearby getaways. This standalone edition includes both the editable TypeScript source and prebuilt files. The server uses Node.js and a persistent SQLite database. The full application runs independently of the client preview.

## Two ways to use this package

- **Client walkthrough** — Extract the ZIP and open `../Public/index.html` in Chrome or Edge. Select **Take a tour** to try bookings, driver actions, operator tools and reviews with example trips. Share only the Public folder with a client. It runs without Node.js and resets when reloaded. No trips are dispatched or payments collected.
- **Full application** — Run the server below to use the connected frontend, accounts, driver approvals and persistent records. It starts with an empty database. Client walkthrough records never enter this database.

## Start on Windows

1. Install Node.js 24 or newer. In a fresh terminal run `node -v` to confirm.
2. Extract the whole ZIP into a folder you can write to. Keep the web and Database folders beside run.cjs.
3. Double-click **Start-RT-Taxi.cmd** or open the Server folder in VS Code, open Terminal and run `node run.cjs`.
4. Open [http://localhost:3000](http://localhost:3000). Keep the terminal open while using the site. Stop it with Ctrl+C.

The prebuilt version needs no npm install. Opening the HTML file directly or running Live Server bypasses the backend. Google Maps directions, GPS and street tiles need network access or device permissions. Local search and fare estimates can work without street tiles.

## Give yourself operator access

There are no default users or passwords. Create your own account on the local website before opening it to others. Use a separate account for each rider or driver.

1. Select **Log in** and then **New rider? Create an account**. Use an email and a unique password of at least 12 characters.
2. From a second terminal in the Server folder run the command below. Replace the example with the exact email of the account you just created and control.
3. Refresh the website and open **Account → Operations** or [http://localhost:3000/dispatch](http://localhost:3000/dispatch).

```sh
node run.cjs operator owner@example.com
```

To revoke this permission, run `node run.cjs operator owner@example.com remove`. Run these commands on the machine that stores the data, with the same DATA_DIR as the server. Email ownership is not verified by this standalone edition. Never give someone access based solely on the email text they submitted.

## Check a complete ride

1. In a separate browser profile, create a driver account. Open **Drive with us** and submit a vehicle type, model, contact number and plate. Check names carefully as riders see them after assignment.
2. As the operator, review the application under **Operations → Drivers**. Verify the actual driver and vehicle documents separately before granting access.
3. In a third browser profile, create a rider account. Select **Vadodara Railway Station** and **Vadodara Airport**, pick the same vehicle category as the driver and submit the request. Use pickup notes to specify the gate or landmark.
4. As the driver, accept the request in **Driver centre**. Alternatively the operator can assign it. An assigned driver has one active job at a time, including advance bookings.
5. In **My rides**, the rider sees the driver, plate, contact number and PIN. Driver location sharing is optional. The driver should keep the page open in the foreground and GPS enabled. The rider view refreshes every ten seconds while visible.
6. The driver marks arrival. The rider checks the vehicle and gives the driver the four-digit PIN. The driver enters it to start and marks the trip complete at the destination. Cash or UPI is settled directly with the driver.
7. The rider can review the completed trip and print its details. The Help centre stores requests and replies. Operators can reply in **Operations → Support**.

In-app updates require the page to be open. There are no SMS or push alerts. A pending request expires 30 minutes after the requested pickup if no one accepts it. Cancellation is available up to the start of the ride.

## Coverage and prices

There are 97 local stops and seven getaways. Pickup and drop locations can be reversed. At least one end must be local. Rider-added map pins are limited by distance from the city centre and listed local stops. This boundary is approximate. Check exact coordinates, especially public vehicle entrances and parking areas, before taking live bookings.

| Category | Seats | Base | Rate per km |
| --- | ---: | ---: | ---: |
| Bike | 1 | ₹15 | ₹6 |
| Auto | 3 | ₹20 | ₹8 |
| Mini | 4 | ₹30 | ₹11 |
| Sedan | 4 | ₹40 | ₹15 |
| SUV | 6 | ₹60 | ₹19 |
| Traveller | 12 | ₹150 | ₹29 |

Bike and Auto are local only. These starting rates need local verification. Review categories, pricing and service boundaries in `Shared/taxi.ts` before operating. Fare estimates use straight-line distance adjusted for road travel or approximate getaway distances unless a routing provider is configured. The server recalculates the price. Parking, tolls and attraction tickets are separate.

## Edit and rebuild

Open a terminal in the Server folder. Run these commands only if you want to change the source or run tests. The included lockfile pins the development dependencies.

```sh
npm ci
npm run check
npm run build
npm test
npm start
```

- `Frontend/` contains the React home, booking, vehicle, destination, profile, driver and dispatch screens and responsive CSS.
- `Frontend/assets/` holds both supplied logos, local fonts, generated taxi and fleet images, real destination photos and credits.
- `Shared/taxi.ts` defines the service area, fares, timing and vehicle data.
- `Backend/dispatch.ts` handles the booking lifecycle, permissions and reviews.
- `Backend/road.ts` handles optional routing.
- `Backend/identity.ts` and `Backend/server.ts` provide account access and HTTP endpoints.
- `Database/schema.sql` contains the initial SQL schema. The service creates a database automatically on the first start.
- `web/` and `run.cjs` are the generated build. Run the build again after changing source files.
- `Tests/` contains the automated tests. Tests use isolated SQLite databases.
- `Database/data/` is created at runtime. Keep it private and backed up. Do not commit it.

Edit the shared frontend source in `Frontend/`. The full build regenerates both `../Public/` and the connected application in `web/` and `run.cjs`. Edits to generated files can be overwritten.

- `npm run build:public` rebuilds only the standalone client folder with its tour and example data.
- `npm run build:server` rebuilds only the connected frontend and backend. The Node.js server serves files from `web/`. It never needs the sibling Public folder.
- The server keeps data in `Database/data/rt.sqlite` by default. Rebuilding leaves the data in place. Never put private files into Public or web. When sharing the preview after changes, zip the whole Public folder including assets.

## Launch on your own host

Use a Node.js host with persistent disk storage. A static GitHub Pages site cannot run the booking, sign-in or dispatch backend. The supplied [GitHub link](https://github.com/shahrishabh1513-jsk/RT-Taxi-Services) is used by the developer logo. No repository changes are made by the ZIP.

Set the following environment variables on the host and use `node run.cjs` as the start command. Run a single server instance with the SQLite database on private persistent storage. Use an HTTPS reverse proxy for customer traffic and forward the original host.

| Variable | Value |
| --- | --- |
| NODE_ENV | production |
| PUBLIC_ORIGIN | Exact HTTPS origin such as https://taxi.example.com without a trailing slash |
| HOST | 127.0.0.1 behind a local proxy or 0.0.0.0 inside an isolated hosting container |
| PORT | Port provided by the host, default 3000 |
| DATA_DIR | Absolute path to a writable, private persistent directory outside web |
| ROUTER_URL | Optional HTTPS base address of an OSRM-compatible driving service you are authorised to use. Omit the route path. |
| TRUST_PROXY | Leave unset unless the only ingress is a trusted proxy that replaces X-Real-IP with the actual client address. Set to 1 only in that case. |

## Before accepting public trips

- Set real business contact and support information, check the booking terms and privacy text, and review applicable transport permissions and insurance for each vehicle class.
- Verify driver identities, documents, vehicle categories and mobile numbers. There is no automatic background or licence check.
- Confirm local fares, coverage points and any additional charges. Plan driver availability for scheduled bookings. Monitor the operations queue during service hours.
- Configure appropriate production map and route providers. The current map uses OpenStreetMap community tiles. Review the [tile policy](https://operations.osmfoundation.org/policies/tiles/) and use capacity suitable for your traffic. Driver GPS needs HTTPS outside localhost.
- Complete security, privacy, account recovery, data retention and load testing before opening public registration. Email verification, password recovery and online payment collection are not included.
- Make a backup with a SQLite-aware tool and test restoration. Keep the database, environment files and customer information out of Git and public directories.

## Credits

Website and developer logos supplied by Rishabh Shah. Hero and fleet images are generated illustrations. The destination photos are from Wikimedia Commons. Author names, original links and licences are in the About page and `Frontend/assets/places/credits.json`. Third-party package licences are in THIRD_PARTY.txt. Font licences are in `Frontend/assets/`.

