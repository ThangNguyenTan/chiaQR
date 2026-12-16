Here is a complete, copy-paste-ready Product &amp; Technical Blueprint for ChiaQR (Chia Tiền Nhóm + Auto VietQR) that you can drop straight into a new repo/project.           

  ──────

   ChiaQR — Group Expense Splitter + Auto VietQR (Project Spec)

  1. The Idea &amp; Why It Wins in Vietnam

  Every group trip (Đà Lạt, Phú Quốc), office lunch, buổi nhậu, or weekly Pickleball / Cầu Lông / Đá banh session in Vietnam ends the same way: someone builds an ugly Excel

  sheet, pastes their bank number in Zalo, and chases friends for 3 days.

  Why Splitwise fails in VN:

  • Forces every friend to download an app and sign up.

  • No Vietnamese bank integration or VietQR.

  • Clunky for 1-night dinners or weekly sports clubs.

  ChiaQR's 30-Second Magic Flow (Zero Login, Zero Backend):

  1. 1 organizer opens the web app → enters friends + who paid what (with 1-tap "Tách nhóm uống bia / không uống bia" or custom splits).

  2. Smart Settlement Engine collapses 12 messy IOUs into the minimum possible transfers (e.g., "Thay vì 11 lượt CK, chỉ cần 4 lượt").

  3. Auto Multi-Person VietQR: Every transfer (Minh → Hùng: 245.000đ) automatically embeds Hùng's live scannable EMVCo VietQR pre-filled with exact amount + diacritic-free

  memo (CHIAQR DA LAT MINH TRA HUNG).

  4. 1-Click Zalo Share:

      • Zero-backend shareable URL (state compressed into URL hash via lz-string) — friends open it inside Zalo, tap their own name, and immediately scan their exact QR.

      • Zalo Summary Card PNG — crisp vertical infographic image listing all transfers + mini QRs to drop straight into the group chat.

  ──────

  2. Killer VN-Specific Features (What Makes It Go Viral)

  • Alcohol / Partial Joiner Split (Tách tiền bia / Kèo tới trễ): Mark expenses as equal, weighted (1x / 0.5x), exact amounts, or uncheck non-drinkers in 1 tap.

  • Smart Rounding (Làm tròn tiền đẹp): Toggle rounding to nearest 1,000đ or 5,000đ so nobody has to transfer 243,333đ.

  • Built-in VN Presets:

      1. Đi Nhậu / Ăn Trưa Văn Phòng (includes food + separate beer split)

      2. Du Lịch Nhóm 3N2Đ (multi-payer hotel, flights, food)

      3. Sân Pickleball / Cầu Lông / Đá Banh (court fee + shuttlecocks + water — huge recurring VN niche!)

      4. Ở Ghép / Tiền Nhà Trọ (rent, electricity, internet)

  • Recipient "Pay My Share" View: When a friend opens the shared link on their phone, they tap their name and only see who they owe + a huge scannable VietQR + Copy STK +

  Tải ảnh QR button.

  • "Đã chuyển ✓" Tracker: Organizer can tick off who has paid inside the app.

  ──────

  3. Monetization Model (100k+ VND/day Target)

  • Hosting cost: 0 VND (static Vite SPA on Vercel/Cloudflare Pages — zero database needed for v1).

  • Price: 49,000 VND one-time lifetime unlock via direct VietQR (impulse price = 1 cup of coffee, 0% gateway fees).

  • Math: Just 3 unlocks/day × 49k = 147k VND/day (~4.4M VND/month).

  • Built-in Viral Loop: Every shared Zalo link &amp; PNG card sent to an 8-person group puts "Chia nhanh bằng [ChiaQR.vn](http://ChiaQR.vn)" in front of 7 new potential organizers for free.

  Free vs. Pro Feature Split

   Feature                                                        │ Free                                 │ ChiaQR Pro (49,000đ once)

  ────────────────────────────────────────────────────────────────┼──────────────────────────────────────┼───────────────────────────────────────────────────────────────────

   Unlimited quick bill splits + minimum-transfer math            │ Yes                                  │ Yes

   Live EMVCo VietQR for all 27 VN banks                          │ Yes                                  │ Yes

   Shareable Zalo link &amp; Zalo text summary                        │ Yes                                  │ Yes

   Saved Groups / Recurring Clubs (with pre-saved Bank BIN &amp; STK) │ Max 1 group (up to 6 people)         │ Unlimited groups &amp; members (huge for Pickleball/office captains!)

   Saved Trip / Event History                                     │ Max 2 events                         │ Unlimited + JSON Backup

   Zalo PNG Summary Card                                          │ With [ChiaQR.vn](http://ChiaQR.vn) footer                │ Watermark-free + 4 card themes

   Itemized Receipt + Proportional VAT / Service Charge / Tip     │ —                                    │ Unlocked

  (Phase 2 optional upsell: AI Receipt Photo Scanner — snap a photo of a long quán nhậu bill → auto-extracts every dish &amp; price.)

  ──────

  4. Technical Architecture (Copy-Paste Ready)

  Tech Stack

  • Frontend: Vite + React 19 + TypeScript (strict: true), pure modular CSS (Astryx-rooted editorial tokens, mobile-first since ~85% of users open it inside Zalo!).

  • Packages: qrcode (offline SVG VietQR), lz-string (URL-hash state compression for zero-backend sharing), html-to-image (Zalo PNG export), lucide-react, vitest.

  • Fonts (native Vietnamese diacritics): Bricolage Grotesque (headings), Be Vietnam Pro (UI/body), JetBrains Mono (tabular VND amounts &amp; STKs).

  • Color Palette: Tactile cafe-receipt paper (#F7F4EE body, #FFFFFF cards), Deep Forest (#1B4332) for "Được nhận lại", Vermilion (#C2410C) for "Cần chuyển".

  Reusable Modules from QRVN (C:\\ThePrinter\\qrvn)

  You can copy these 4 battle-tested files straight into the new repo:

  1. src/lib/vietqr.ts — EMVCo NAPAS 247 TLV builder + CRC-16/CCITT-FALSE + Vietnamese diacritic stripper.

  2. src/data/banks.ts — 27 verified Vietnamese bank BINs.

  3. src/config/seller.ts — Single owner payout config (bankBin, accountNumber, zaloLink, proPriceVnd: 49000, licenseSalt).

  4. src/lib/license.ts + scripts/gen-key.mjs — Deterministic Base32 Pro key generator/verifier (change prefix to CHIA-XXXX-YYYY-ZZZZ).

  Core Data Model (src/types/split.ts)

    export interface Member {

      id: string;

      name: string;

      bankBin?: string;

      accountNumber?: string;

      accountName?: string;

    }

    export type SplitMode = 'equal' | 'weight' | 'exact';

    export interface Expense {

      id: string;

      title: string;

      amount: number;           // VND

      paidById: string;         // [Member.id](http://Member.id)

      splitMode: SplitMode;

      participantIds: string\[\]; // Selected members for 'equal'

      weights?: Record&lt;string, number&gt;; // e.g., { memberA: 1, memberB: 0.5 }

      exactShares?: Record&lt;string, number&gt;;

      tag?: 'food' | 'drinks' | 'stay' | 'sport' | 'transport' | 'other';

    }

    export interface Transfer {

      id: string;

      fromId: string;

      toId: string;

      amount: number;           // Rounded VND

      paid?: boolean;

    }

    export interface SplitSession {

      id: string;

      title: string;

      date: string;

      roundingStep: 1 | 1000 | 5000;

      members: Member\[\];

      expenses: Expense\[\];

      paidTransferIds: string\[\];

    }

  Core Settlement Algorithm (src/lib/settlement.ts)

  1. For each expense, compute each participant's share (equal, weight, or exact).

  2. Compute every member's netBalance = totalPaid - totalOwed.

  3. Split into creditors (netBalance &gt; 0) and debtors (netBalance &lt; 0), sorted descending by absolute amount.

  4. Greedy two-pointer settlement:

      • Match largest debtor with largest creditor: transferAmt = min(debtorAbs, creditorAmt).

      • Apply optional roundingStep (1000 or 5000 VND).

      • Decrement both balances and advance whichever reaches \~0.

  5. Output { balances, transfers, naiveTransferCount, savedTransferCount } — guarantees ≤ N − 1 transfers and surfaces the fun "Tiết kiệm X lượt chuyển khoản" stat.

  Zero-Backend Share Link (src/lib/shareUrl.ts)

  • Serialize SplitSession with compact keys → LZString.compressToEncodedURIComponent(json) → [https://chiaqr.vn/#s=&lt;encoded&gt;](https://chiaqr.vn/#s=<encoded>).

  • When the app loads with #s=..., open directly in Guest Pay View:

      • Header: Trip title + total spend + per-person summary.

      • "Bạn là ai?" member chip selector → filters to only your outgoing transfers with large scannable VietQRs + 1-tap Copy STK/Amount/Memo + "Tạo nhóm mới của bạn" CTA.

  Planned File Structure

    chiaqr/

    ├── index.html

    ├── package.json

    ├── scripts/gen-key.mjs               # `npm run gen-key -- --order CQ8492` -&gt; CHIA-...

    └── src/

        ├── config/seller.ts              # Your bank + Zalo + 49k price + salt

        ├── data/

        │   ├── banks.ts                  # 27 verified NAPAS BINs (from QRVN)

        │   └── presets.ts                # Nhậu, Đà Lạt Trip, Pickleball, Nhà trọ

        ├── types/split.ts

        ├── lib/

        │   ├── vietqr.ts                 # EMVCo NAPAS 247 generator (from QRVN)

        │   ├── settlement.ts             # Min-transfer algorithm + balance breakdown

        │   ├── shareUrl.ts               # lz-string encode/decode for #s=... links

        │   ├── license.ts                # CHIA-XXXX-YYYY-ZZZZ verifier

        │   ├── storage.ts                # Saved squads (Free: 1), saved trips (Free: 2)

        │   ├── export.ts                 # Zalo PNG summary card + formatted Zalo text

        │   └── **tests**/

        │       ├── settlement.test.ts    # Conservation of money, min transfers, weights, rounding

        │       ├── shareUrl.test.ts      # Round-trip compression &amp; malformed hash fallback

        │       └── vietqr.test.ts        # CRC16 vector + diacritic stripping

        └── components/

            ├── TopBar.tsx

            ├── MemberManager.tsx         # Add friends + optional bank details + saved squads

            ├── ExpenseList.tsx           # Quick-add expense + equal/weight/drinks toggle

            ├── SettlementBoard.tsx       # Min-transfer cards + live inline SVG VietQR per card

            ├── GuestPayView.tsx          # Clean mobile view when opened from a shared #s= link

            ├── ZaloSummaryCard.tsx       # Exportable vertical PNG card for Zalo group chats

            └── ProModal.tsx              # 49k VietQR lifetime unlock + instant key input

  ──────

  5. Vietnam Go-To-Market (Fastest First 50 Sales)

  1. Pickleball &amp; Badminton Facebook Groups (Highest Conversion): Pitch directly to club hosts ("Chủ sân / chủ kèo Pickleball đỡ phải tính tiền sân + tiền cầu rồi nhắn STK

  mỗi tuần — lưu sẵn danh sách đội 1 lần, bấm 1 nút ra QR từng người").

  2. Threads VN (Viral Reach): Post a real mobile screenshot showing "Đi nhậu 8 đứa, 3 đứa không uống bia — tách tiền + ra mã VietQR cho từng đứa trong 20 giây".

  3. Office Zalo / Slack: Share it the next time your own team orders lunch or goes out — let the shared link do the selling.

  ──────

  6. Copy-Paste Prompt for Your New Project

  You can paste this directly into a fresh chat in your new repo:

  │ Build ChiaQR, a mobile-first, zero-backend Vietnamese Group Expense Splitter + Auto VietQR web app using React 19, TypeScript (strict), Vite, qrcode, lz-string, html-to-

  │ image, lucide-react, and vitest.

  │

  │ Follow the full specification above:

  │

  │ 1. Implement a pure client-side EMVCo NAPAS 247 VietQR builder (CRC-16/CCITT-FALSE, 27 Vietnamese bank BINs, diacritic stripping).

  │ 2. Implement a unit-tested minimum-transfer settlement engine supporting equal, weighted (e.g., drinkers vs non-drinkers), and exact splits with optional 1,000đ / 5,000đ

  │ rounding.

  │ 3. Implement zero-backend shareable URLs (#s=... via lz-string) with a dedicated mobile "Bạn là ai?" Guest Pay View where each friend taps their name to scan their exact

  │ VietQR.

  │ 4. Include 4 VN presets (Đi Nhậu, Du Lịch Nhóm, Pickleball/Cầu Lông, Tiền Nhà Trọ), 1-click Zalo Summary PNG export, and Copy Zalo text message.

  │ 5. Include a 49,000 VND one-time VietQR Pro unlock modal + offline signed license key system (CHIA-XXXX-YYYY-ZZZZ) + scripts/gen-key.mjs CLI, gating unlimited saved

  │ squads/members, unlimited trip history, watermark-free PNG cards, and itemized tax/tip splitting.

  │ 6. Design with a tactile Editorial Cafe-Receipt aesthetic (Bricolage Grotesque, Be Vietnam Pro, JetBrains Mono, warm #F7F4EE paper, #1B4332 forest green, #C2410C

  │ vermilion). Verify with npm test, npm run build, and desktop + mobile (390×844) browser screenshots.