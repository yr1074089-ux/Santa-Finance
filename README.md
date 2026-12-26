# Santa Finance

A full-stack lending platform: Spring Boot 3 REST API + MySQL, JWT security, and a web UI served from the same app.
Built for learning. It is not a real lender: payments are simulated, the credit score is a sample, and no bureau, KYC or SMS provider is connected.

## What is inside

**Public site:** home with a live EMI check, product pages (features, eligibility, documents, fees), calculators (EMI with yearly breakdown, loan eligibility, part-payment impact), branch finder, FAQs, about.

**Customer portal (My account):**
- Overview: total outstanding, next EMI, overdue and due-soon alerts, sample credit score, recent applications
- My loans: loan account page with repayment schedule, payment history, Pay EMI (or pay in advance), Part-payment, Foreclose (with a quote), auto-debit switch, receipts, statement (CSV and print) and NOC for closed loans
- Applications: status timeline, document upload and download
- Profile and KYC: PAN, date of birth and address submission, verification status, change password
- Support: raise requests and read replies
- Sign in with password or mobile OTP (demo OTP is shown on screen)

**Admin console:** dashboard (disbursed, collected, outstanding, overdue, charts), application review (approve, reject, mark under review, disburse), loan accounts and their payments, customers and KYC review, support tickets, loan product management.

Flow: customer applies -> admin approves -> customer's KYC must be verified -> admin disburses -> loan account appears in the portal.

## Run
1. Install Java 17+, Maven 3.9+ and MySQL 8.
2. Set `spring.datasource.username` and `spring.datasource.password` in `src/main/resources/application.properties`. The `santa_finance` database is created automatically.
3. If you ran an earlier version of this project, drop the old `santa_finance` database first so the new tables are created cleanly.
4. Run `mvn spring-boot:run` and open http://localhost:8080
5. Demo logins (created on first start):
   - Admin: `admin@santafinance.com` / `Admin@123`
   - Customer with an active loan: `demo@santafinance.com` / `Demo@1234` (mobile 9876543210 for OTP)
   - Customer with pending KYC and an approved loan: `priya@santafinance.com` / `Demo@1234`
6. Before any real use, change `santa.jwt.secret` and the admin password, and set `santa.otp.demo=false` after connecting an SMS provider. Set `santa.seed-demo=false` to skip demo data.

Run tests with `mvn test`.

## Structure
- `model/` entities: User, LoanProduct, LoanApplication, LoanDocument, LoanAccount, Payment, Ticket, Branch
- `repo/` Spring Data JPA repositories
- `service/` AuthService (password and OTP), LoanService, AccountService (disburse, EMI, part-payment, foreclosure, schedule), ProfileService (KYC), TicketService, AnalyticsService, ProductService, EmiCalculator, FileStorageService
- `web/` REST controllers and error handling
- `security/` JWT service, filter, security rules
- `config/DataSeeder` products, branches and demo data
- `static/` index.html, css/style.css, js/ (core, public, portal, admin, main)

## API summary
| Area | Endpoints | Access |
|---|---|---|
| Auth | POST /api/auth/register, /login, /otp/request, /otp/verify | public |
| Catalogue | GET /api/products, /api/products/{id}, /api/branches?q=, /api/emi | public |
| Applications | POST /api/applications, GET /mine, GET /{id}, POST /{id}/documents, GET /api/documents/{id} | signed in |
| Loan accounts | GET /api/accounts, /{id}, /{id}/schedule, /{id}/payments, /{id}/foreclosure-quote; POST /{id}/pay, /prepay, /foreclose, /autodebit | owner (read: admin too) |
| Profile | GET/PUT /api/profile, POST /api/profile/kyc, /password | signed in |
| Support | POST /api/tickets, GET /api/tickets/mine | signed in |
| Admin | /api/admin/stats, /analytics, /applications, /applications/{id}/decision, /applications/{id}/disburse, /accounts, /customers, /customers/{id}/kyc, /tickets, /tickets/{id}, /products | admin |
