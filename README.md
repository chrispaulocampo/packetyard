# PacketYard: Network Equipment Store

An online store for switches, routers, firewalls, access points, cabling and power,
with a web UI, a REST API and a **COBOL backend that does all the business logic**.

## Run it

**GitHub Codespaces:** Code > Codespaces > Create codespace on main. When it finishes building:

```bash
npm start      # compiles the COBOL, then serves http://localhost:3000
npm test       # 10 end-to-end tests: API + COBOL
```

In the **Ports** tab, right-click port 3000 and choose **Open in Browser**. The preview window inside
the editor may only show an error icon.

**Locally:** needs Node.js 20+ and GnuCOBOL (`cobc`). On Ubuntu/Debian: `sudo apt-get install gnucobol3`.

## Host it as a website

The root `Dockerfile` runs the store on any host that builds Docker images, for example a Render web service.
On Render's free plan the site sleeps after 15 minutes without traffic, and stock resets when it restarts.
A public site lets anyone place demo orders.

## How the three parts work together

```
Browser (public/)  --HTTP/JSON-->  Node API (server.js)  --stdin-->  COBOL (cobol/shop.cob)
                   <--JSON-------                        <--stdout--        |
                                                                    data/catalog.dat
```

1. The page calls `GET /api/products`. Node runs the COBOL program with `LIST`,
   and COBOL reads the catalog file.
2. When you press **Add to cart** (or **Remove**), the page calls `POST /api/quote`:
   `{"items":[{"code":"PP-24","qty":"2"}]}`
3. Node writes plain text to the COBOL program:
   ```
   QUOTE
   PP-24|2
   END
   ```
4. COBOL validates, calculates and prints:
   ```
   LINE|PP-24|24-Port Cat6 Patch Panel|2|1600.00|3200.00
   SUBTOTAL|3200.00
   DISCOUNT|0|0.00
   VAT|384.00
   SHIPPING|250.00
   TOTAL|3834.00
   STATUS|OK
   ```
5. Node turns those lines into JSON and the page displays them.
6. Submitting the payment reference calls `POST /api/orders`, which runs the same checks and then saves the new stock.

Clicking a product card shows its specifications. These are display-only text in `public/app.js`.

**My orders** lists every checkout. COBOL appends each one to `data/orders.dat` and adds up the grand total.

## Checkout and receipt

**Proceed to checkout** (in the cart, or in **My orders**) shows the amount and a payment QR, takes a reference number, then shows a printable receipt.
Put your own QR image at `public/qr.png` (or `.jpg`). It is git-ignored so it is not published.
This is a demo: COBOL checks the reference format and blocks reuse, but **nothing verifies that money was received**.

| File | Job |
|---|---|
| `public/` | UI: collects quantities and formats results. No arithmetic on money. |
| `server.js` | API: routes requests, blocks malformed input, translates text to JSON. |
| `cobol/shop.cob` | Catalog reading, validation, subtotals, discount, VAT, shipping, stock. |
| `data/catalog.seed.dat` | Starting products (fixed-width records: code, name, category, price, stock). |

## API

| Method | Path | Result |
|---|---|---|
| GET | `/api/products` | Product list |
| GET | `/api/orders` | Past orders and grand total |
| POST | `/api/quote` | Totals, stock unchanged |
| POST | `/api/orders` | Totals, stock reduced |
| POST | `/api/reset` | Starting stock restored |

`422` means COBOL rejected the order (see `errors`), `400` means the request itself was malformed.

## Business rules (demo values, all in COBOL)

- Quantity must be a whole number from 1 to 9999 and not more than the stock
- Repeated lines for one product are added together before the stock check
- Discount: 5% from ₱50,000 subtotal, 10% from ₱150,000
- VAT: 12% on the discounted amount (listed prices exclude VAT)
- Shipping: free when the discounted amount is ₱20,000 or more, otherwise ₱250

The **Reset stock** button restores the starting stock (so does `npm run reset-stock`, with the server stopped).
It is a demo helper: remove it before making the site public.
