# Pack&Go – Full-Stack Travel Booking Platform

![Pack&Go Banner](Admin/src/assets/admin.png)

**Pack&Go** is a full-stack travel booking and management platform designed to simplify the entire travel experience. It connects travelers, administrators, and travel operators through three dedicated portals, providing a centralized system for discovering trips, managing bookings, handling payments, and coordinating travel operations.

Built using the MERN stack, Pack&Go focuses on secure authentication, organized application architecture, responsive interfaces, and reliable backend operations.

---

## 🌐 Live Application

| Application | Link |
|---|---|
| User Portal | [Pack&Go](https://pack-and-go-eight.vercel.app/) |
| Admin Portal | [Admin Dashboard](https://pack-and-go-admin.vercel.app/) |
| Backend API | [Backend Server](https://pack-and-go-pd7d.onrender.com/) |

---

## 📌 Table of Contents

- [Project Overview](#-project-overview)
- [Application Portals](#-application-portals)
- [Key Features](#-key-features)
- [Technology Stack](#-technology-stack)
- [Application Architecture](#-application-architecture)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Configuration](#-environment-configuration)
- [Running the Application](#-running-the-application)
- [Authentication and Security](#-authentication-and-security)
- [Payment Integration](#-payment-integration)
- [API Documentation](#-api-documentation)
- [Development](#-development)
- [Future Improvements](#-future-improvements)
- [Author](#-author)

---

## 📖 Project Overview

Pack&Go is designed to manage the complete travel booking workflow through three interconnected applications:

1. **User Portal:** Allows travelers to explore destinations, discover trips, make bookings, and manage their journeys.
2. **Admin Portal:** Provides administrative control over trips, bookings, operators, and platform operations.
3. **Operator Portal:** Provides travel operators with access to their assigned trips and operational activities.

All three portals communicate with a centralized Express.js backend, which handles authentication, business logic, API requests, database operations, and payment processing.

The project follows a modular backend architecture with separate controllers, routes, models, middlewares, and services to maintain code organization and scalability.

---

## 🚀 Application Portals

### 1. User Portal

The user-facing application provides travelers with an intuitive interface for exploring and managing their travel experiences.

**Key Features:**
- User registration and authentication.
- Browse and explore available trips.
- Search and filter travel packages.
- Detailed trip information and itineraries.
- Booking and reservation management.
- Secure Stripe checkout integration.
- Payment status and booking management.
- User profile and account management.
- Responsive interface for desktop, tablet, and mobile.

### 2. Admin Portal

The administrative application provides centralized control over the platform.

**Key Features:**
- Admin authentication and protected routes.
- Dashboard analytics and performance overview.
- Trip and package management.
- Booking management.
- Operator management.
- Operator trip assignments and requests.
- Feedback management.
- Administrative settings and account management.
- Responsive dashboard with mobile navigation.

### 3. Operator Portal

The operator application supports travel operators in managing their assigned responsibilities.

**Key Features:**
- Secure operator authentication.
- Protected operator dashboard.
- Assigned trip management.
- Trip-related operational information.
- Operator-specific application access.

---

## ✨ Key Features

| Feature | Description |
|---|---|
| Multi-Portal Architecture | Three interconnected applications for different user roles. |
| Authentication | Secure login and registration with JWT-based authentication. |
| Role-Based Access | Protected access for users, admins, and operators. |
| Trip Management | Manage travel packages, details, and itineraries. |
| Booking Management | Handle reservations and booking information. |
| Online Payments | Stripe Checkout integration. |
| API Security | Rate limiting, password hashing, and protected endpoints. |
| Responsive UI | Interfaces designed for multiple screen sizes. |
| Centralized Backend | Shared API and database infrastructure. |

---

## 🛠 Technology Stack

### Frontend

- **React.js** – Component-based user interfaces.
- **Vite** – Development server and build tooling.
- **React Router DOM** – Client-side routing.
- **Zustand** – State management.
- **TanStack Query** – Server-state management in the Admin Portal.
- **React Hook Form** – Form handling.
- **CSS Modules / CSS3** – Component styling and responsive layouts.
- **Axios** – HTTP requests and API communication.

### Backend

- **Node.js** – JavaScript runtime.
- **Express.js** – Backend framework and REST API development.
- **MongoDB** – NoSQL database.
- **Mongoose** – MongoDB object modeling.
- **JWT** – Authentication and authorization.
- **bcrypt** – Password hashing.
- **Multer** – File upload handling.
- **Stripe** – Payment processing.
- **Express Rate Limit** – API request protection.
- **Swagger** – API documentation.

### Development Tools

- Git and GitHub
- Postman
- MongoDB Atlas
- Stripe CLI
- VS Code
- ESLint

---

## 🏗 Application Architecture

Pack&Go follows a multi-application architecture with a centralized backend.

```text
                  PACK & GO
                      |
          +-----------+-----------+
          |           |           |
       User App    Admin App   Operator App
          |           |           |
          +-----------+-----------+
                      |
                REST API Layer
                      |
              Express.js Backend
                      |
          +-----------+-----------+
          |           |           |
       Routes    Middlewares   Services
          |           |           |
          +-----------+-----------+
                      |
                  Controllers
                      |
                 Mongoose ODM
                      |
                  MongoDB
                      |
               External Services
                /          \
             Stripe      Cloud Services
```

The architecture separates frontend responsibilities from backend business logic, making the application easier to maintain and extend.

---

## 📁 Project Structure

The repository is organized into separate frontend applications and a centralized backend.

```text
Pack-and-Go/
│
├── Admin/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── api/
│   │   ├── store/
│   │   └── App.jsx
│   └── package.json
│
├── Backend/
│   ├── src/
│   │   ├── configs/
│   │   ├── controllers/
│   │   ├── middlewares/
│   │   ├── models/
│   │   ├── routes/
│   │   └── scripts/
│   ├── server.js
│   └── package.json
│
├── Frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── apis/
│   │   └── App.jsx
│   └── package.json
│
└── README.md
```

*Note: The Operator Portal is also part of the application; its directory should be documented here using its actual repository folder name.*

---

## ⚙️ Getting Started

Follow these instructions to set up the project locally.

### Prerequisites

Make sure you have installed:

- [Node.js](https://nodejs.org/) (v18 or higher).
- npm.
- [MongoDB](https://www.mongodb.com/) local installation or Atlas account.
- [Git](https://git-scm.com/).

### 1. Clone the Repository

```bash
git clone https://github.com/Anirudh-1816/Pack-and-Go.git

cd Pack-and-Go
```

### 2. Install Dependencies

Install dependencies separately for each application.

**Backend:**

```bash
cd Backend
npm install
```

**User Portal:**

```bash
cd ../Frontend
npm install
```

**Admin Portal:**

```bash
cd ../Admin
npm install
```

Repeat the installation process for the Operator Portal from its application directory.

---

## 🔐 Environment Configuration

Create the required `.env` files in the respective application directories.

**Frontend:**

Configure the backend API base URL using the environment variable expected by the frontend configuration.

Example:

```env
VITE_API_BASE_URL=http://localhost:8080/api
```

**Backend:**

Configure the following settings using the exact variable names expected by the backend configuration:

- MongoDB connection string.
- JWT secret and expiration settings.
- Server port.
- Frontend origin / CORS settings.
- Stripe secret key.
- Stripe webhook signing secret.
- Any additional third-party service credentials used by the application.

**Important:**
- Never commit `.env` files or API secrets to GitHub.
- Use separate credentials for development and production.
- Keep sensitive environment variables on the server.

---

## ▶️ Running the Application

Start each application in a separate terminal.

**Terminal 1 – Backend**

```bash
cd Backend
npm run dev
```

**Terminal 2 – User Portal**

```bash
cd Frontend
npm run dev
```

**Terminal 3 – Admin Portal**

```bash
cd Admin
npm run dev
```

Start the Operator Portal separately using its configured development script.

The default local development addresses are:

| Application | Address |
|---|---|
| User Portal | http://localhost:5173 |
| Backend | http://localhost:8080 |

Admin and Operator development ports depend on their Vite configurations.

---

## 🔒 Authentication and Security

Security is an important part of the Pack&Go backend.

Implemented security mechanisms include:

- JWT-based authentication.
- Password hashing using bcrypt.
- Protected API routes.
- Role-based authorization.
- Rate limiting to help prevent excessive API requests.
- Cookie-based authentication support.
- Input validation and request handling.
- Secure payment verification through Stripe webhooks.

These mechanisms help protect user accounts, restrict unauthorized access, and maintain reliable application operations.

---

## 💳 Payment Integration

Pack&Go uses **Stripe** for online payment processing.

The payment workflow includes:

1. User selects a travel package.
2. Backend validates the booking and creates a Stripe Checkout Session.
3. User is redirected to Stripe Checkout.
4. Stripe processes the payment.
5. Stripe sends an event to the backend webhook.
6. The backend verifies the webhook signature and processes the payment event.
7. The corresponding booking payment status is updated in MongoDB.

The webhook-based approach allows payment confirmation to be handled independently of the user's browser redirect.

---

## 📚 API Documentation

The backend follows a RESTful API architecture.

API endpoints are organized by application functionality, with separate routes and controllers for different resources.

**Swagger / OpenAPI** is used to document backend API endpoints and make API exploration and testing easier.

---

## 🧑‍💻 Development

The project follows a modular development approach:

- Reusable React components.
- Separation of UI and business logic.
- Centralized API communication.
- Structured backend MVC architecture.
- Reusable middleware and service logic.
- Organized state and server-state management.
- Git-based version control and feature branches.

---

## 🔮 Future Improvements

- Advanced trip discovery and recommendation system.
- Enhanced booking and cancellation workflows.
- More detailed analytics and reporting.
- Improved operator workflow automation.
- Additional notification capabilities.
- Expanded automated testing and monitoring.

---

## 👨‍💻 Author

**Anirudh Singh**

Full-Stack MERN Developer

- GitHub: [Anirudh-1816](https://github.com/Anirudh-1816)
- Project: [Pack & Go](https://github.com/Anirudh-1816/Pack-and-Go)

---

**Pack&Go – Making travel planning and management easier, smarter, and more connected.**