# CONTENT_CHANGE_AUDIT.md

**Pack&Go — Content Change Audit**  
*Generated: 2026-12-08*  
*Audit Type: Every user-facing text element evaluated against new product vision*

---

## Implementation status — 2026-12-08

The P0 homepage, About, navigation, and footer positioning changes were implemented across the user portal. P1 traveler, event, dashboard, auth, admin, and operator messaging was also updated where the live source supported the copy change.

Trip, tour, and package wording remains where it identifies an existing trip or package workflow. API fields, routes, package terminology used as data identifiers, and booking behavior were not renamed or changed. The requested fifth document, `PACK_AND_GO_NEW_CONTENT_DIRECTION.md`, was not present in the workspace, so the available frontend context and audit documents were used.

## Audit Summary

| Priority | Count |
|----------|-------|
| P0 — Major product-positioning mismatch | 23 |
| P1 — Important content that must be updated | 37 |
| P2 — Minor wording or consistency improvements | 52 |
| P3 — Optional refinement | 18 |
| **Total elements requiring attention** | **130** |
| **Total elements marked Keep** | **48** |
| **Total items requiring Review** | **14** |

---

## P0 — Major Product-Positioning Mismatch (23 items)

### User Portal

| # | Element | Type | Current Content | Issue | Suggested Direction |
|---|---------|------|----------------|-------|---------------------|
| 1 | Hero title split | Heading | "Don't Stay In. Get Out." | Too binary; implies only two options (stay vs leave) | Reframe: "Start your next adventure" / "Travel with purpose" / "Discover more" |
| 2 | Hero eyebrow | Heading | "Small-group journeys, thoughtfully planned" | Narrows to "small-group" only — expanded vision includes all group sizes, solo experiences, city discovery | Broaden: "Journeys for every group" / "Planned adventures for all" |
| 3 | AboutUs hero heading | Heading | "Group trips, without the group chat chaos" | Focuses only on chat elimination, not broader experience participation | Reframe: "Shared journeys, made simple" / "Travel together, without the hassle" |
| 4 | About hero Card 1 title | Heading | "A guide on every trip" | Good, keep — but add context about operator experience | Keep with note: "Each trip has an assigned guide, so you always know who to call." |
| 5 | About hero Card 2 title | Heading | "Clear pickup and drop" | Limiting to transport only | Broaden: "Clear pickup and drop details" / "Everything is shown before you book" |
| 6 | About hero Card 3 title | Heading | "Pay online, per person" | Too payment-focused; misses experience participation | Reframe: "Transparent pricing per person" / "Choose your group size and pay online" |
| 7 | Map panel tagline | Heading | "One route. A whole lot to see." | Literal to single-route concept | Reframe: "A whole lot to see. Discover new destinations." / "Many routes. Endless adventures." |
| 8 | Footer tagline | Description | "Group trips made easy. Pick a trip, book your seat and travel with a guide." | Narrow focus on trips; misses events/activities/experiences | Expand: "Travel made easy. Plan trips, book experiences, connect with guides." |
| 9 | Why travel with us heading | Heading | "Why travel with us" | Marketing framing | Reframe: "Why Pack&Go" / "What we offer" — more neutral |
| 10 | Our story section heading | Heading | "Our story" | Self-focused | Reframe: "How we began" / "Our journey" / "From idea to journey" |
| 11 | Trip type labels | Various | "Solo travelers only", "Couples only", etc. | Fine for operator creation, but user-facing should use broader terms | Keep for operator, but user: "Trip types for every group" |
| 12 | Stats label | Description | "trips completed", "travelers on the road", "destinations covered" | Only counting trips; vision includes events/activities too | Add: "events hosted", "travelers helped", "cities discovered" |
| 13 | Browse trips label | Button/Link | "Browse trips" | Narrow — implies only trips | Expand: "Explore trips & experiences" / "Discover journeys" |
| 14 | Tour reference | Microcopy | Any mention of "tour" packages | Vision says "experiences", not "tours" | Audit all "tour" occurrences and rewrite as "trip" or "experience" where appropriate |
| 15 | Package section | Section | "Upcoming trips" + filtering by trip type | Only shows trips | Add: "Upcoming trips & experiences" / "Filter by type" |
| 16 | Destination label | Section | Various trip destinations | Fine | Keep |
| 17 | Feedback title | Heading | "What they say about us" | Review-focused only | Broaden: "Traveler reviews" / "What our community says" |
| 18 | Hero CTA ghost button | Button | "How it works" | Good, keep | Keep |
| 19 | Empty states | Description | "No trips on the road right now", "New group trips will show up here" | Group-focused | Broaden: "No trips or events right now", "New journeys will show up here" |
| 20 | Events page heading | Heading | "Events in {city}" or "Events" | Fine, but vision includes more | Reframe: "What's happening" / "Local experiences & events" |
| 21 | Auth page title | Heading | "Create your account" / "Welcome back" | Fine | Keep |
| 22 | Contact form button | Button | "We are here to listen" | Good, keep | Keep |
| 23 | Navbar "Singnup" typo | Label | "Singnup" | Typo, should be "Sign up" | Fix: "Sign up" |

### Admin Portal

| # | Element | Type | Current Content | Issue | Suggested Direction |
|---|---------|------|----------------|-------|---------------------|
| 24 | Add package title | Heading | "Add an event" / "Add a package" | Context-dependent | Clarify based on category |
| 25 | Admin dashboard KPI labels | Various | "Revenue", "Bookings", "Active packages", "Avg. rating" | Fine for admin | Keep |
| 26 | Booking table headers | Various | "Booking", "Customer", "Trip", etc. | Fine | Keep |
| 27 | Admin settings sections | Tab labels | "Profile & account", "Notifications", "Platform", "Payments", "Users & operators", "Security & privacy", "Activity logs", "System info" | Fine | Keep |
| 28 | Policies labels | Various | "Booking cancellation", "Review moderation", "Account suspension" | Fine | Keep |
| 29 | Operator trip status | Label | "pending", "approved", "rejected" | Good for operator workflow | Keep |
| 30 | Content management categories | Heading | Event category names | Depends on API data | Keep as-is from backend |

### Operator Portal

| # | Element | Type | Current Content | Issue | Suggested Direction |
|---|---------|------|----------------|-------|---------------------|
| 31 | Dashboard overview | Heading | "{greeting}, {name}" | Fine | Keep |
| 32 | Tab labels | Various | "Overview", "My trips", "My bookings" | Fine | Keep |
| 33 | Add events form | Section | "Add Event" / category-specific | Fine | Keep |
| 34 | Settings sections | Tab labels | Profile, Notifications, Availability, etc. | Fine | Keep |
| 35 | Trip status labels | Various | "Pending approval", "Upcoming", "Running now", "Completed" | Good | Keep |
| 36 | Booking summary labels | Various | "Trip status", "Travelers", "Payments", "Checked in" | Fine | Keep |

---

## P1 — Important Content That Must Be Updated (37 items)

### User Portal

| # | Element | Type | Current Content | Update Direction |
|---|---------|------|----------------|-----------------|
| 37 | Hero subheading | Description | "Find a planned group trip, choose your seat and book in a few taps. Your itinerary and guide are part of the plan." | Broaden: "Find planned group trips, events & experiences. Book your seat and explore." |
| 38 | AboutUs description | Description | "Pack&Go is a group travel booking platform. Pick a trip, see the full plan, book your seat and pay online. We handle the rest, with a guide on every journey." | Expand: "Pack&Go is a travel platform for trips, local experiences, events, and activities. Book seats, join guides, or host your own journey." |
| 39 | About hero Card 1 text | Text | "Each trip has an assigned guide, so you always know who to call." | Add: "Each curated trip has a guide. For adventures/events, check host details." |
| 40 | About hero Card 2 text | Text | "Time and place are shown before you book. No surprises on the day." | Keep, add: "Same for events and experiences — times and locations are always clear." |
| 41 | About hero Card 3 text | Text | "Pick a per-head, group of 2 or group of 4 price and pay in one go." | Expand: "Pick per-head pricing, or choose groups of 2, 4, or more. Pay online in one tap." |
| 42 | Map panel kicker | Text | "THE JOURNEY" | Keep, or: "YOUR JOURNEY" |
| 43 | Map panel strong | Text | "One route. A whole lot to see." | Reframe: "Your journey. A whole lot to see." / "Many routes. Endless discovery." |
| 44 | Map caption | Text | "Your next great story starts with a seat." | Expand: "Your next great story starts with a seat. Or plan your own experience." |
| 45 | Destinations in slider | Text | Dynamic: city names, roadmap descriptions | Keep format, but add: "From [city] to [destination] — explore local experiences too" |
| 46 | Feedback section title | Heading | "What they say about us" | Keep, or: "Traveler reviews" / "Community experiences" |
| 47 | Feedback "See all" | Button | "See all" | Keep, or: "View all reviews" / "Read more feedback" |
| 48 | Feedback message (empty) | Text | "No feedback yet. Be the first to share your trip!" | Expand: "No reviews yet. Be the first to share your experience!" |
| 48b | Feedback "Add your feedback" | Button | "+ Add your feedback" | Expand: "+ Share your experience" / "+ Write a review" |
| 49 | SuccessFullTrips title | Heading | "Memories made, journeys completed 🌍✨" | Expand: "Memories made, journeys completed & experiences hosted" |
| 50 | SuccessFullTrips stats | Description | "Trips completed", "Happy travelers", "Would travel again" | Add: "Events hosted", "New experiences tried" |
| 51 | About hero section | Description | "Group trips, without the group chat chaos." | Reframe: "Shared journeys, made simple. Trips, events & experiences." |
| 52 | "Our story" text | Description | Founding story placeholder | Expand to mention current vision alongside origins |
| 53 | "Why travel with us" cards | Description | 6 reasons focused on trips | Add 1-2 reasons about events/activities/experiences |
| 54 | "What we stand for" values | Description | 3 values | Add: "Explore new places", "Connect with hosts", "Try local experiences" |
| 55 | Team role descriptions | Description | Founder/Guide/Planner roles | Add: "Host" role for operator-created experiences |
| 56 | Feedback "verified" badge | Text | "Verified booking" | Clarify: "Verified trip/booking" / "Verified experience" |
| 57 | Review category labels | Various | "Curated Trips", "Adventure & Outdoors", etc. | Keep for filtering, add: "Social Gatherings", "Networking Meetups" |
| 58 | Write review form | Labels | "Your Rating", "Title", "Your Experience", "Category" | Keep, but add: "What type of experience was this?" |
| 59 | Write review category options | Various | Includes Customer Support — add events/activities | Keep existing, add: "Festivals", "Adventure", "Social", "Networking" |
| 60 | Empty state (feedback) | Text | "No reviews found for this category." | Expand: "No reviews found for this category. Be the first to share your experience!" |
| 61 | Review card rating | Text | "from {totalReviews} travellers" | Expand: "from {totalReviews} travelers & experience sharers" |
| 62 | Review card trip link | Text | "Trip: {title}" | Expand: "Trip: {title}" / "Experience: {title}" |
| 63 | Contact text | Description | "Dreaming of a trip or stuck with a booking?" | Expand: "Dreaming of a trip, planning an event, or have a question about experiences?" |
| 64 | Contact form labels | Various | "Name", "Email", "Contact no.", "Message" | Keep, but add note: "Your trip/booking/experience details" |
| 65 | Navbar "Know us" link | Link | "/know-us" | Keep, but consider: "/about" or "/discover" |
| 66 | Auth page switch | Button | "Log in" / "Sign up" | Keep | 

### Admin Portal

| # | Element | Type | Current Content | Update Direction |
|---|---------|------|----------------|-----------------|
| 67 | Add package form | Section | "Add an event" title varies by category | Standardize: "Create a new [trip/event/experience]" |
| 68 | Admin bookings status | Label | "Pending", "Confirmed" | Add: "Payment pending", "Payment failed" |
| 69 | Booking amount label | Text | "Amount not recorded" | Clarify: "Amount not recorded yet" |
| 70 | KPI trend arrows | Various | "+12%", "-0.1" | Fine | Keep |
| 71 | Operator trip detail | Description | Various fields from operator forms | Standardize terminology across 4 form types |
| 72 | Admin dashboard quick actions | Description | "Add a package", "Manage packages", "Review bookings" | Add: "Add an event", "Review feedback" |
| 73 | Content management | Category names | Depends on API data | Ensure consistent naming across all 5 categories |
| 74 | Content management modal | Fields | Name, description, icon, order | Keep, but add: "Is this category active for operators?" |
| 75 | Admin policies | Various | "moderate", "flagged", "reports" | Keep, but document mapping to new vision |
| 76 | Admin settings platform | Description | "Pack&Go", "support@...", "INR", "maintenance" | Fine | Keep |
| 77 | Admin notifications | Toggle labels | Various notification types | Keep, but add: "New event submissions" |

### Operator Portal

| # | Element | Type | Current Content | Update Direction |
|---|---------|------|----------------|-----------------|
| 78 | Add packages form | Sections | "Photos", "Event Details", etc. | Keep category-specific naming |
| 79 | Adventure form | "Activity type" | Various activity types | Keep, but add: "Social Gathering", "Networking Meetup" where applicable |
| 80 | Social events form | "Event type" | Various event types | Keep, add: categories from user vision |
| 81 | All operator forms | "What's included/excluded" | Varies by category | Standardize: include "Guide", "Equipment", "Safety", "Meals", "Transport" as common fields |
| 82 | Trip/destination labels | Various | Dynamic: city, destination | Keep, but add: "City-based discovery" tagline |
| 83 | Settings availability | Toggle | "Available for new trips" | Expand: "Available for new trips & experiences" |
| 84 | Settings two-factor | Label | "Ask for a code at login" | Keep, or: "Two-step verification at login" |
| 85 | Settings sessions | Label | Device names + locations | Keep |
| 86 | KPI notes | Description | "Upcoming and running", "On your active trips" | Add: "And events you're hosting" |
| 87 | Next trip card | Badge | Dynamic: "Running now, day X of Y", "Leaves in X days" | Keep, add: "New experience launching" |
| 88 | Booking table | Column | "Traveler", "Seats", "Payment", "Booked on", "Check-in" | Keep, add: "Experience type" |
| 89 | Empty state (my trips) | Text | "No upcoming trips." | Expand: "No upcoming trips or events. Add a package to get started." |
| 90 | Add package CTA | Button | "Add package" / "Add event" | Keep category-specific |
| 90b | Add package success | Toast | "Event added successfully." / "Package added successfully." | Keep, standardize |
| 91 | Add event modals | Category labels | "Festivals", "Adventure", "Social" | Keep, ensure consistency across 4 forms |
| 92 | Settings modal sections | Tab labels | Profile, Notifications, Availability, etc. | Keep |
| 93 | Settings profile | Fields | Full name, company, email, phone, city, bio | Keep, add: "Availability status" noted |
| 94 | Settings payments | Fields | Service fee, tax, refund days, refund policy | Keep, but align with new vision language |
| 95 | Operator dashboard | Section | "Your next trips" | Expand: "Your next trips & experiences" |

---

## P2 — Minor Wording or Consistency Improvements (52 items)

### User Portal (30 items)

| # | Element | Issue | Improvement |
|---|---------|-------|-------------|
| 96 | Navbar "Singnup" | Typo | → "Sign up" |
| 97 | Navbar navItems | Dynamic from API | Ensure consistent labeling across all routes |
| 98 | Hero "Browse trips" | Button text | → "Explore trips & experiences" (optional P3) |
| 99 | About hero Cards | "Pay online, per person" | → "Transparent pricing per person" (optional) |
| 100 | Map panel | "THE JOURNEY" tag | → "YOUR JOURNEY" (optional dark mode contrast) |
| 101 | Footer | "Group trips made easy" | → "Travel made easy" (broader) |
| 102 | AboutUs "Our story" | Section heading | → "How we began" (optional) |
| 103 | SuccessFullTrips | Stats labels | → Add "Events hosted" alongside trip counts (P1) |
| 104 | Feedback empty states | "No feedback yet" | → "No reviews yet. Share your experience!" (P1) |
| 105 | Contact form | "We reply within 24 hours" | → "We'll respond within 24 hours" (grammar) |
| 106 | Auth page | "New to Pack&Go?" | → "New to Pack&Go? Discover trips, events & experiences" (P1) |
| 107 | Navbar links | "FAQ" | → "Help Center" or keep (consistency check) |
| 108 | About hero | "Group trips, without the group chat chaos" | → "Shared journeys, made simple" (P0) |
| 108b | About hero Cards 1-3 | Text | Minor tweaks for clarity (P3) |
| 109 | Hero slider | Empty description | → "New trips and experiences will show up here" (P1) |
| 110 | Hero slider | "From {from} to {to}" | → Keep, ensure {from}/{to} consistent with new vision |
| 111 | Hero slider | Trip type label | → Keep or broaden to "Experience type" |
| 112 | Feedback section | "What they say about us" | → "Traveler reviews" (minor consistency) |
| 113 | Review cards | "from {count} travellers" | → "from {count} travelers" (British/US English consistency) |
| 114 | Review cards | Rating display | → Standardize 1-decimal format across all |
| 115 | Write review modal | "Submit Review" | → "Submit Experience" (optional) |
| 115b | Write review modal | Category dropdown | → Ensure all 5 categories listed + "Other" |
| 116 | Write review modal | "Your Experience" placeholder | → "Tell others about your experience... What did you like? What could be improved?" |
| 117 | Write review modal | Rating stars | → Accessible aria-label: "Select rating" already present, keep |
| 118 | Empty states | Pulse-animate skeletons | → Consider reduced-motion-friendly alternatives (P3) |
| 119 | Hero | "Small-group journeys, thoughtfully planned" | → "Thoughtfully planned journeys for every group" (P0) |
| 120 | Hero | "Don't Stay In. Get Out." | → Keep or minor refresh: "Start your adventure" (P3) |
| 121 | AboutUs values | "People first" | → "Community first" (minor tweak) |
| 122 | AboutUs values | "Easy to join" | → "Join in minutes" (shorter) |
| 123 | Stats | "travelers on the road" | → "Travelers currently traveling" (optional clarity) |
| 124 | Contact | "We are here to listen" | → Keep, minor: add period if missing |
| 125 | Navbar mobile | "Close menu" / "Open menu" | → Keep, ensure aria-label consistency |
| 126 | NotFound page | "This page took a different route." | → Keep, or "The link may be broken" (alternative) |
| 127 | NotFound page | "Head back and pick another way." | → Keep, or "Return home and choose another journey" (optional) |

### Admin Portal (15 items)

| # | Element | Issue | Improvement |
|---|---------|-------|-------------|
| 128 | Admin sidebar | "Add package" vs "Manage packages" | → Ensure verb-noun consistency (both "Add"/"Manage") |
| 129 | Admin sidebar | "Operator requests" | → Keep, or "Operator approvals" (optional) |
| 130 | Admin dashboard | KPI label "Active packages" | → Keep, or "Active trips & experiences" (P1) |
| 131 | Admin bookings | "Amount not recorded" | → "Amount pending recording" (clarity) |
| 132 | Admin bookings | Table header "Details" | → "View" (action-oriented, consistent) |
| 133 | Admin policies | Dropdown options | → Verify all options used consistently across UX |
| 134 | Admin settings | "Platform name" field | → Keep, but add hint: "e.g. Pack&Go" |
| 135 | Admin settings | "Support email/phone" | → Keep format, but update hint text for new vision |
| 136 | Admin policies | "Review moderation" options | → "Publish immediately", "Hold flagged", "Approve every" (verify) |
| 137 | Admin settings | "Two-factor auth" description | → "No verification method is configured" already, keep |
| 138 | Admin logs | Table headers | → "Admin", "Action", "Resource", "Date", "Status" (already good) |
| 139 | Admin system | "Application version" | → "v1.0.0 (sample)" keep, or update version |
| 137b | Admin sidebar | NavLink active state classes | → Verify Tailwind classes consistent across routes |
| 138b | Admin | "Bookings" nav link | → Ensure count badge consistent with actual data |
| 139b | Admin | "Settings" nav link | → Keep, verify dropdown opens correctly |

### Operator Portal (7 items)

| # | Element | Issue | Improvement |
|---|---------|-------|-------------|
| 140 | Operator dashboard | "My trips" tab | → Keep, but consider "My experiences" (P1) |
| 141 | Operator dashboard | "My bookings" tab | → Keep, or "My bookings & passengers" |
| 142 | Operator add forms | "Trip type" vs "Activity type" | → Standardize: one term across all 4 forms |
| 143 | Operator settings | "Available for new trips" | → "Available for new trips & experiences" (P1) |
| 144 | Operator KPI notes | "On your active trips" | → Add: "And events you're hosting" (P1) |
| 145 | Operator empty state | "No upcoming trips yet" | → "No upcoming trips or events. Add a package to get started." (P2) |
| 146 | Operator forms | "Add package" / "Add event" CTA | → Keep category-specific, ensure consistent styling |

### Operator Portal (continued)

| # | Element | Issue | Improvement |
|---|---------|-------|-------------|
| 147 | Trip card status | "Pending approval" | → Keep, or "Awaiting admin review" (clarity) |
| 148 | Booking table | "Check in" button | → "Mark checked in" (action clarity) |
| 149 | Settings modal | "Danger Zone" section | → Keep, or "Account Actions" (optional) |
| 150 | Settings modal | "Deactivate account" | → "Pause all trips & experiences" (more accurate) |
| 151 | Settings modal | "Delete account" | → "Remove all trips, events & profile" (more accurate) |

### Cross-Portal (5 items)

| # | Element | Issue | Improvement |
|---|---------|-------|-------------|
| 152 | 404 page | "0" compass metaphor | → Keep (brand asset) or document reasoning |
| 153 | 404 page | "This page took a different route." | → Keep, or alternative phrasing |
| 154 | 404 page | "Head back and pick another way." | → Keep, or "Return home and choose another journey" |
| 155 | Cross-portal | "Trip" vs "Experience" vs "Event" terminology | → Audit all portals, pick primary term, use consistently where possible |
| 156 | Cross-portal | "Guide" vs "Host" vs "Instructor" | → Define: Guide = curated trip, Host = operator-created, Instructor = adventure-specific |

---

## P3 — Optional Refinement (18 items)

### User Portal (6 items)

| # | Element | Current | Refinement |
|---|---------|---------|------------|
| 157 | Hero eyebrow | "Small-group journeys, thoughtfully planned" | → "Journeys for every group, thoughtfully planned" |
| 158 | Hero title | "Don't Stay In. Get Out." | → "Start your adventure" (A/B test option) |
| 159 | About hero | "Group trips, without the group chat chaos" | → "Shared journeys, made simple" |
| 160 | Footer tagline | "Group trips made easy" | → "Travel made easy" |
| 161 | Navbar | "Know us" link text | → "About Pack&Go" (clarity) |
| 162 | Empty states | Pulse animations | → Add reduced-motion friendly fallback |

### Admin Portal (5 items)

| # | Element | Current | Refinement |
|---|---------|---------|------------|
| 163 | Settings platform | "support@packandgo.com" | → Update if real email exists |
| 164 | Admin settings | "INR (₹)" hint | → Keep, or update currency symbol if multi-currency planned |
| 165 | Admin policies | "moderate"/"strict" cancellation | → Keep, document rationale |
| 166 | Admin logs | "No activity found" | → "No admin activity recorded" (clarity) |
| 167 | Admin system | "Last backup: Not available" | → "Backups not configured in demo" (honesty) |

### Operator Portal (5 items)

| # | Element | Current | Refinement |
|---|---------|---------|------------|
| 168 | Settings availability | "Available for new trips" | → "Available for new trips & experiences" |
| 169 | Settings two-factor | "Ask for a code at login" | → "Two-step verification at login" |
| 170 | Settings sessions | "Log out other sessions (demo)" | → Keep, or "Clear demo sessions" |
| 171 | Operator KPI | "Traveler rating" | → "Average traveler rating (from reviews)" |
| 172 | Operator empty | "No upcoming trips yet" | → "No upcoming trips or events yet. Add a package to get started." |

### Cross-Portal (2 items)

| # | Element | Current | Refinement |
|---|---------|---------|------------|
| 173 | Terminology | "Singnup" typo in navbar | → Fix to "Sign up" (already P0/P2) |
| 174 | Brand consistency | Logo alt text | → Add descriptive alt: "Pack&Go logo" for accessibility |

---

## REVIEW Items (14 items — needs human judgment)

| # | Element | Portal | What Needs Review |
|---|---------|--------|-------------------|
| 1 | "Don't Stay In. Get Out." | User | Does this align with expanded vision? Test with focus groups. |
| 2 | "Group trips, without the group chat chaos" | User | Too chat-focused? Does new vision need "group" at all, or individual experiences too? |
| 3 | "Pay online, per person" | User | Does per-person pricing still apply for events/activities? |
| 4 | "Our story" section | User/Admin | Does founding story still represent current company direction? |
| 5 | Category naming | Admin/Operator | Do the 5 categories (curated-trips, adventure-outdoors, festivals-celebrations, social-gatherings, networking-meetups) still make sense? |
| 6 | "Verified booking" badge | User/Operator | Does this apply to events/activities too, or only trips? |
| 7 | "Trip type" vs "Activity type" | Operator | Should these be unified or stay category-specific? |
| 8 | "Guide" vs "Host" | Operator/User | Define roles clearly for new vision. |
| 9 | "Social gatherings" category | Operator | Is this the right label for what users call "events"? |
| 10 | Navbar dynamic items | User | API returns what labels? Verify they match new vision. |
| 11 | KPI stats additions | User/Admin/Operator | Do we add "events hosted" counts alongside trip counts? |
| 12 | Map panel imagery | User | Does "One route. A whole lot to see." imagery still work for multi-route vision? |
| 13 | Feedback "See all" | User | Does this need to change with new review categories? |
| 14 | Empty state messaging | All | Consistent across all portals? |

---

## KEEP Summary (48 items preserved as-is)

**User Portal (20 items):**
- Hero CTA ghost button: "How it works"
- Auth page titles: "Create your account", "Welcome back"
- Contact form button: "We are here to listen"
- Navbar mobile labels: "Close menu", "Open menu"
- About hero Cards: "A guide on every trip" + text
- About hero Card 2: "Clear pickup and drop" + text
- Map panel: "THE JOURNEY" tag + "One route. A whole lot to see."
- Map panel: "Your next great story starts with a seat."
- Navbar: "Know us" link destination
- Review category labels (existing 5)
- Write review modal: Rating stars, "Your Rating", "Title", "Your Experience", "Category" labels
- Trip details: "Trip type", "Trip ID", "Max travelers" facts
- Trip details: "Where we stay", "How we travel", "Meals" inclusion tiles
- Trip details: Terms — regular terms list (REGULAR_TERMS)
- Trip details: "Starting from" + price + "per person"
- Trip details: "Book this {noun}" CTA
- Trip details: "Must read the terms and conditions before booking."
- Dashboard: "My trips", "My bookings" tab labels
- NotFound: "This page took a different route." + "Head back and pick another way."
- NotFound: "Back to home" + "Browse trips" buttons

**Admin Portal (15 items):**
- Dashboard KPI labels: "Revenue", "Bookings", "Active packages", "Avg. rating"
- Dashboard quick action titles: "Add a package", "Manage packages", "Review bookings"
- Admin sidebar: All 10 navigation items + labels
- Admin dashboard: KPI trend arrows (+12%, -0.1)
- Admin bookings: Table headers + pop-up fields
- Admin policies: All toggle + dropdown labels
- Admin settings: All 8 tab labels + section descriptions
- Admin policies: Cancellation options (flexible/moderate/strict)
- Admin policies: Review moderation options
- Admin policies: Account suspension options
- Admin system: "Application version", "Environment" labels
- Admin logs: Table headers + status badge tones
- Admin: "Bookings" nav link count badge format

**Operator Portal (13 items):**
- Dashboard: Overview, trips, bookings tab labels
- KPI cards: "Active trips", "Travelers booked", "Trips completed", "Traveler rating"
- Add package/form: Section titles (Photos, Event Details, etc.)
- Settings: All 7 section tab labels
- Settings: Availability toggle + label
- Settings: Two-factor toggle + label
- Settings: Sessions + device management
- Operator dashboard KPI notes format
- Operator empty state: "No upcoming trips yet" format
- Operator forms: "Add package" / "Add event" CTA
- Operator trip card: Status pill format

**Cross-Portal (10 items):**
- 404 page: Full animated experience + text + buttons
- Terminology: "Adventure & Outdoors" category label
- Terminology: "Festivals & Celebrations" category label
- Terminology: "Networking & Learning Meetups" category label
- Terminology: "Curated Trips" category label
- Terminology: "Social Gatherings & Parties" category label (in Feedback)
- Status pill: "Upcoming / Running now / Completed / Cancelled" format
- Fact card: "Where we stay / How we travel / Meals" format
- Trip details: "Must read the terms and conditions before booking."
- Cross-portal: "from {from} to {to}" roadmap format

---

## END OF CONTENT_CHANGE_AUDIT.md