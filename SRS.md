# Pack & Go
## Software Requirements Specification

## 1. Purpose

Pack & Go is a travel booking platform with three distinct applications:

- **Traveler Website** — Public-facing site where visitors browse trips, create accounts, book trips, and pay online ,join the trips.
- **Admin Dashboard** — Staff application for managing trips, reviewing bookings, approving operators, and overseeing the platform.
- **Operator Portal** — Dedicated portal where approved operators create and manage their own trips, view bookings, and track their business.

This document describes the current system as implemented.

## 2. People Who Use the System

| Role | Description |
|------|-------------|
| **Visitor** | Browses public trips and website content, submits contact requests. |
| **Traveler** | Registered user who verifies email via OTP, browses trips, books trips, pays via Stripe, views their bookings and payment status. |
| **Operator** | Applies for an account, waits for admin approval, then creates and manages their own trips, views bookings on their trips, tracks availability. |
| **Admin** | Signs in to the admin dashboard, manages all trips (create/hide/delete), reviews all bookings, approves/rejects operator applications, manages operator status. |

## 3. Main Features

### 3.1 Accounts & Authentication

**Traveler**
- Registers with email, full name, gender, password, city, terms acceptance, and OTP verification.
- Verifies email via a one-time passcode (OTP) sent by email before registration completes.
- Signs in with email and password.
- Session maintained via secure, HTTP-only cookie.
- Can sign out and view account details.
- Can update password (current, new, confirm).
- Can set/get theme preference (light/dark/system).

**Operator**
- Applies with name, email, password, phone, location, experience, and optional profile photo.
- Application stored with status `pending` until admin reviews.
- Receives email notification when approved or rejected.
- If rejected, sees rejection reason; if pending, sees waiting message.
- After approval, signs in with email and password.
- Session maintained via secure, HTTP-only cookie (separate from traveler/admin cookies).
- Can sign out.
- Can view logged-in devices/sessions in settings popup.
- Creates trips via 3-step form; submitted trips require admin approval before travelers can book them.

**Admin**
- Signs in with email and password (pre-created admin account).
- Role-based access control via `role: "admin"` on user document.
- Session maintained via secure, HTTP-only cookie.

### 3.2 Trips

**Public (Visitor/Traveler)**
- Views only active trips (`isActive: true`) with future dates.
- Trip detail page shows: banner, thumbnail, route (from/to), guide, date, duration, pickup/drop times and locations, price per person, trip type, included meals, accommodation tier, travel tier, terms, roadmap.
- Can book available trips.

**Admin**
- Creates trips with banner + thumbnail (uploaded to Cloudinary).
- Sets all trip fields: route, guide, date, timings, duration, price, type, inclusions, terms, roadmap.
- Toggles trip visibility (`isActive`) without deleting.
- Deletes trips permanently.
- Views all trips (active/inactive) in management list.

**Operator**
- Creates trips via 3-step form: basic info → pricing & details → images & roadmap.
- Submits trip for admin approval; trip saved with `status: "pending"` and linked to operator.
- Views only their own trips in dashboard, grouped by status (upcoming, running, completed).
- Sees traveler count per trip.
- Cannot edit or delete trips after submission; only admin can change status.
- On submit: loading state + toast feedback; success resets form and clears image previews.

**Trip Statuses**
- `pending` — Operator-submitted, awaiting admin review.
- `approved` — Visible to public, bookable (default for admin-created trips).
- `rejected` — Not visible, operator sees rejection reason.
- `isActive` toggle — Admin can hide/show approved trips without deletion.

**Operator Trip Approval Flow**
- Admin views all operator-submitted trips at `/admin/operator-trips` (pending/approved/rejected tabs).
- On approve: a copy is published to the public `Trip` collection (status `approved`, `isActive: true`) and the original `OperatorTrip` gets `approvedTrip` linking to that copy. Travelers can now discover and book it.
- On reject: operator sees the rejection reason in their dashboard; the trip stays in `rejected` status and is never shown publicly.

**Booking Operator-Created Trips**
- Approved operator trips (via `OperatorTrip` with `status: "approved"` and `isActive: true`) are bookable by travelers.
- The booking flow resolves the `OperatorTrip` to its published `Trip` copy via the `approvedTrip` reference.
- All standard booking validations apply: trip must be active, not deleted, and future-dated.
- Payment flow uses the published `Trip` copy's `pricePerHead` for the payment amount snapshot.

### 3.3 Bookings & Payments

**Booking Flow**
- Signed-in traveler selects trip and number of travelers.
- Trip can be an admin-created `Trip` or an approved operator-created `OperatorTrip` (resolved to its published `Trip` copy via `approvedTrip`).
- Server calculates total from stored `pricePerHead` (never trusts client-sent price).
- Booking snapshot stores: trip, traveler count, amount (in paise), currency (INR), timestamps.
- Stripe Checkout session created; traveler redirected to Stripe.
- Payment verified via signed Stripe webhook (`checkout.session.completed`).
- Booking confirmed only after webhook verification; returning from Stripe alone is not proof.
- Payment statuses: `pending`, `paid`, `failed`, `refunded`.
- Booking statuses: `pending`, `confirmed`, `cancelled`, `refunded` (separate from payment status).

**Retry & Edge Cases**
- Failed payments can be retried (new Stripe session).
- Snapshot pricing protects against price changes mid-booking.
- Duplicate payments and refunds recorded for manual follow-up.
- `paymentReviewRequired` flag set if webhook amount differs from booking amount.

**Traveler View**
- Sees own bookings with trip details, payment status, booking status.

**Admin View**
- Sees all bookings across all trips with traveler details, payment status, booking status.

**Operator View**
- Sees bookings for their own trips: approved operator-created trips (resolved to published `Trip` copy) and any admin-created trips assigned to them.
- Passenger list per trip with traveler name, phone, seats, payment status, booked date.
- Check-in button for upcoming/running trips (tracks checked-in travelers).

### 3.4 Operator Dashboard

- **Overview**: Greeting, next trip card (countdown or "running now"), KPIs (active trips, travelers booked, completed trips, rating), upcoming trips list, availability toggle, profile card.
- **My Trips**: Filterable list (upcoming/running/completed/all) with traveler counts, status badges, "View passenger list" action. Trips show status: `pending` (awaiting admin approval), `approved` (bookable by travelers), `rejected` (with reason).
- **My Bookings**: Trip selector dropdown → passenger list with check-in functionality, payment status badges, booking dates. Shows bookings for approved operator trips (via published `Trip` copy) and assigned admin trips.
- **Availability Toggle**: Operator sets themselves available/unavailable for new trip assignments.
- **Profile**: Shows name, email, phone, location, experience, status, profile image.
- **Logout**: Clears cookie and redirects to login.

### 3.5 Admin Dashboard

- **Sidebar Navigation**: Manage packages, check bookings, operator requests, gallery, messages, feedbacks, settings.
- **KPIs**: Revenue, bookings count, active packages, average rating (with trend indicators).
- **Quick Actions**: Add package, manage packages, review bookings.
- **Upcoming Trips Panel**: Scrollable list with date, booking progress bar, fill status chips (open/filling/full).
- **Operator Requests**: List of pending/approved/rejected operators with approve/reject actions and rejection reason field.
- **Operator Trips**: Tabbed list of all operator-submitted trips (pending/approved/rejected). Approve publishes a public copy; reject requires a 10+ character reason shown to the operator.
- **Manage Packages**: Full CRUD for trips with image uploads.

### 3.6 Website Content & Contact

- Dynamic content loaded from backend: navigation links, cities, buttons, content blocks.
- Contact form (signed-in travelers only) stores message and emails both visitor and site contact address.
- Email service used for OTP verification, contact confirmations, operator status notifications.

## 4. System Overview

| Component | Technology |
|-----------|------------|
| Traveler Website | React 19 + Vite + React Router + Tailwind CSS |
| Admin Dashboard | React 19 + Vite + React Router + Tailwind CSS |
| Operator Portal | React 19 + Vite + React Router + Tailwind CSS |
| Backend API | Node.js + Express + Mongoose (MongoDB) |
| Image Storage | Cloudinary (banners, thumbnails, profile photos) |
| Payments | Stripe Checkout + signed webhooks |
| Email | Configured mail service (Nodemailer) |
| Auth | JWT in HTTP-only cookies, bcrypt password hashing |
| Apis | `axios` |
| Validation | Zod schema validation |
| Device Tracking | Session model with device fingerprinting |

- Three independent React apps, each deployed separately.
- All apps share the same backend API URL (`VITE_API_URL`).
- CORS configured for known frontend origins.
- API documented via Swagger at `/api-docs`.

## 5. Key Rules

- Only active (`isActive: true`) and future-dated trips shown to visitors.
- Past-dated trips cannot be booked.
- Traveler count must be a positive integer (max defined by `MAX_TRAVELERS`).
- Booking price snapshot used for retries; trip price changes don't affect existing bookings.
- Payment status ≠ booking status; both tracked independently.
- Secrets (Stripe keys, MongoDB URI, JWT secret, Cloudinary credentials, email credentials) never in frontend code or committed to source control.
- Stripe test keys for development; live keys supported for production.
- Operator-created trips require admin approval before going live.
- Admin can only see/manage operator requests; operators cannot see other operators.
- Check-in only allowed for upcoming/running trips.
- User registration validated via Zod schema (email, fullName 2-20 chars, gender enum, password 8+ chars, city, terms=true, OTP 6 digits).
- Device sessions tracked with fingerprint (IP, user-agent, device info) for security.
- Theme preference persisted per user (light/dark/system).

## 6. Important Quality Requirements

- Responsive on mobile and desktop.
- Role-based access enforced on all private routes (frontend + backend).
- Server validates all booking and payment inputs before state changes.
- Stripe webhooks verified via signature + raw body.
- Errors returned with HTTP status code and clear message.
- No SLA, uptime, or response-time targets defined yet.

## 7. External Services & Setup

Required environment variables:

| Service | Variables |
|---------|-----------|
| MongoDB | `MONGO_URI` |
| JWT | `JWT_SECRET` |
| Cloudinary | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` |
| Stripe | `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `CLIENT_URL` |
| Email | `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM` |
| Frontend | `VITE_API_URL` (points to backend) |


this are the not the `actual url or secrets or any apis`

See `PAYMENT_INTEGRATION.md` for Stripe setup and testing details.

## 8. API Reference

Backend API documented in Swagger UI at **`/api-docs`** on the backend host (e.g., `http://localhost:8080/api-docs`). Includes all endpoints, request/response schemas, authentication, and common error responses.

### 8.1 Operator Trip Endpoints

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/operator/trips` | Operator | Create a new operator trip (multipart form with banner, thumbnail, JSON meals & roadmap). Saved as `pending`. |
| `GET` | `/operator/trips` | Operator | List the signed-in operator's trips. |
| `GET` | `/operator/trips/:id` | Operator | Get one operator trip. |
| `GET` | `/admin/operator-trips` | Admin | List all operator trips (query `?status=pending\|approved\|rejected`). |
| `POST` | `/admin/operator-trips/:id/approve` | Admin | Approve operator trip → publishes copy to public `Trip` collection. |
| `POST` | `/admin/operator-trips/:id/reject` | Admin | Reject operator trip (requires `rejectionReason` ≥ 10 chars). |

### 8.2 Payment Endpoints (Trip Booking)

The payment service supports booking both admin-created trips (in `Trip` collection) and approved operator-created trips (in `OperatorTrip` collection, resolved via `approvedTrip` to published `Trip` copy).

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/payments/create-checkout` | Traveler | Create or resume Stripe Checkout session for a trip (admin `Trip` or approved `OperatorTrip`). Body: `tripId`, `travelers`. |
| `GET` | `/payments/status/:bookingId` | Traveler | Get payment status for a booking (own bookings only). |
| `POST` | `/payments/webhook` | Stripe | Stripe webhook endpoint (signed, raw body) for `checkout.session.completed`, `checkout.session.expired`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`. |

## 9. Not Included in Current Version

- Trip reviews and ratings from travelers
- Loyalty points or referral programs
- Multi-language support
- AI-powered trip recommendations
- WhatsApp / SMS notifications
- Live Stripe payments (test mode only)
- Operator trip editing after submission
- Traveler trip cancellation by user
- Automated refund processing

## 10. Recent Changes (v2.0)

### 10.1 User Registration with Zod Validation
- Added comprehensive Zod validation schema for traveler registration
- Fields validated: email (format, lowercase), fullName (2-20 chars), gender (enum), password (8+ chars), city, terms (literal true), OTP (6 digits)
- Server-side validation via middleware before controller execution

### 10.2 User Model Enhancements
- Enabled Mongoose validators on User schema: email format/length, fullName min/max, gender enum, password min/max
- Theme preference field with default 'system'

### 10.3 Theme Preference
- Users can set theme: light, dark, or system
- Persisted in user document
- Retrieved on each session for consistent UI

### 10.4 Device Session Tracking
- Session model tracks: userId, role, device fingerprint (IP, user-agent, device type/browser/OS), login/logout times, active status
- Operators can view their active sessions in settings popup
- Secure logout clears session and HTTP-only cookie

### 10.5 API Additions

#### User Auth Endpoints
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `POST` | `/users/register` | Public | Register traveler with Zod-validated data + OTP |
| `POST` | `/users/login` | Public | Login, returns JWT in HTTP-only cookie, creates session |
| `POST` | `/users/logout` | User | Logout, clears cookie, marks session ended |
| `GET` | `/users/me` | User | Get current user profile |
| `PUT` | `/users/password` | User | Update password (current, new, confirm) |
| `GET` | `/users/theme` | User | Get theme preference |
| `PUT` | `/users/theme` | User | Update theme preference (light/dark/system) |

#### Device Sessions (Operator)
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/operator/sessions` | Operator | List active device sessions |
| `DELETE` | `/operator/sessions/:id` | Operator | Revoke specific session |

### 10.6 Operator Trip Booking Support (v2.1)
- Payment service updated to resolve operator-created trips (`OperatorTrip`) to their published `Trip` copy via `approvedTrip` reference
- Travelers can now book approved operator trips through the standard checkout flow
- All booking validations (active, future-dated, not deleted) apply to the resolved `Trip` copy
- Payment amount snapshots use the published `Trip` copy's `pricePerHead`