# COMPLETE_CONTENT_INVENTORY.md

**Pack&Go — Complete Content Inventory**  
*Generated: 2026-12-08*

---

## 1. USER PORTAL (Frontend)

### Page: Homepage (`/`)
**Component: `Navbar`**
- Brand Name: "Pack" + "&" + "Go"
- NavLinks: Loaded dynamically from API (e.g., Home, Trips, About us, Contact, FAQ, Sign up)

**Component: `Hero`**
- Eyebrow: "Small-group journeys, thoughtfully planned"
- Title: "Don't Stay In. Get Out."
- Description: "Find a planned group trip, choose your seat and book in a few taps. Your itinerary and guide are part of the plan."
- Buttons: "Browse trips", "How it works"
- Highlights: "Planned itineraries", "Guides on every trip", "Easy online booking"
- Map Panel: "THE JOURNEY", "One route. A whole lot to see.", "Jaipur", "To Us", "New Adventures", "Your next great story starts with a seat."

**Component: `AboutHero`**
- Heading: "Group trips, without the group chat chaos."
- Description: "Pack&Go is a group travel booking platform. Pick a trip, see the full plan, book your seat and pay online. We handle the rest, with a guide on every journey."
- Button: "Know More"
- Card 1: "A guide on every trip" — "Each trip has an assigned guide, so you always know who to call."
- Card 2: "Clear pickup and drop" — "Time and place are shown before you book. No surprises on the day."
- Card 3: "Pay online, per person" — "Pick a per-head, group of 2 or group of 4 price and pay in one go."

**Component: `HeroSlider`**
- Empty Title: "No trips on the road right now"
- Empty Description: "New group trips will show up here as soon as they are added."
- Buttons: "Explore destinations", "Contact us"
- Active Slide Fields: Title (e.g., "Goa"), Tag (e.g., "From Jaipur | 05 Jan"), Description (Roadmap), Info labels ("Trip type", "Per person", "Duration"), Buttons ("Book a seat", "Explore")

**Component: `FeedbackSection`**
- Title: "What they say about us"
- Button: "+ Add your feedback"
- Button: "See all"

---

### Page: About Us (`/know-us`)
**Component: `AboutUs`**
- Heading: "Our story"
- Story paragraphs: "Planning a trip...", "So we built Pack&Go...", "[YOUR FOUNDING STORY...]"
- Heading: "Why travel with us"
- Reasons:
    - "A guide on every trip" / "Each trip has an assigned guide..."
    - "The whole plan, up front" / "Roadmap..."
    - "Pricing that is easy to read" / "Pay per person..."
    - "Comfort you choose" / "Pick budget, deluxe..."
    - "Terms in plain sight" / "Read the trip terms..."
    - "Book and pay online" / "Reserve your seat..."
- Heading: "What we stand for"
- Values:
    - "No surprises" / "What you read on the trip page..."
    - "People first" / "Good trips come from good guides..."
    - "Easy to join" / "Joining a group trip should take minutes..."
- Heading: "The people behind your trip"
- Team card: Name, Role, About (Founder/Guide/Planner)
- Stats: "trips completed", "travelers on the road", "destinations covered"
- Heading: "Ready for your next trip?"
- Description: "See what is leaving soon and grab a seat. Questions first? Write to us at [YOUR EMAIL] or call [YOUR PHONE]."
- Button: "Browse upcoming trips"

---

### Page: Packages (`/package`)
**Component: `Packages`**
- Title: "Upcoming trips"
- Search Placeholder: "Search destinations or trips..."
- Buttons: "All" (Filter), Filter Chips (dynamic), Sort dropdown (Leaving soonest, Price: low to high, Price: high to low)
- Trip Cards: Title, Date (Day/Month), Seats badge ("Sold out", "Only N seats left"), Price, Button ("Book a seat", "View trip")

---

### Page: Contact Us (`/contact-us`)
**Component: `Contact`**
- Title: "Tell us about your plans and problems."
- Description: "Dreaming of a trip or stuck with a booking? Share it with us and our team will get back to you."
- Info: "Email us", "Call us", "We reply within 24 hours"
- Form Labels: "Name", "Email", "Contact no.", "Message"
- Placeholders: "Your name", "@example.com", "10-digit mobile number", "Tell us about your plans or problems..."
- Button: "We are here to listen"

---

## 2. ADMIN PORTAL (Admin)

### AdminSidebar
- Dashboard, Add package, Manage packages, Bookings, Operator requests, Operator trips, Content management, Feedback, Settings, Add admin.

### AdminDashboard
- KPIs: Revenue, Bookings, Active packages, Avg. rating
- Actions: "Add a package", "Manage packages", "Review bookings"

### AdminBookings
- Stats: Total bookings, Confirmed, Pending, Revenue
- Table Headers: Booking, Customer, Trip, Travel date, Seats, Amount, Payment, Status, Details
- Pop-up Title: Booking ID

---

## 3. OPERATOR PORTAL (Operators)

### Sidebar / Dashboard
- Overview, My trips, My bookings, Add Events, Settings, Log out
- Stats: Active trips, Travelers booked, Trips completed, Traveler rating

### OperatorAddPackage (Curated Trips)
- Form Titles: Photos, Event Details, Pricing and Capacity, Location and Schedule, Meals and travel, Terms, Date and price
- Roadmaps: "Edit roadmap", "Add place", "Days stayed", "What we do here"

### SettingsModal
- Sections: Profile, Notifications, Availability, Security, Payments, Documents, Danger Zone
- Profile: "Full name", "Company name", "Email", "Phone", "City", "About you"
- Notifications: New booking, Booking cancelled, Payment received, etc.
- Availability: Days of the week availability, times

---

**End of COMPLETE_CONTENT_INVENTORY.md**

---

## Implementation update — 2026-12-08

The frontend was updated to present Pack&Go as a travel discovery platform for trips, local experiences, events, and activities.

Primary content changes include:
- Homepage hero, feature cards, empty states, footer, and metadata now use broader travel and experience terminology.
- The About page now describes Pack&Go's wider purpose and distinguishes guides on trips from hosts of experiences.
- Trip-specific data, routes, booking fields, and API contracts remain unchanged.
- Events and city discovery copy now describes local experiences and events consistently.
- User dashboard, auth, contact, and review copy now use traveler and experience-oriented language.
- Admin navigation and dashboard labels clarify trips and hosted experiences.
- Operator navigation, availability, KPIs, and empty states now cover trips and experiences.

The original inventory above is retained as a historical record; items marked as trip-specific were kept where they describe implemented trip workflows.