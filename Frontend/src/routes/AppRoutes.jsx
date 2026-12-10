import { lazy, Suspense } from "react";
import { Routes, Route, useLocation } from "react-router-dom";

import Navbar from "../Components/Navbar/Navbar";
import Footer from "../Components/Footer/Footer";
import Reveal from "../Components/Animations/Reveal";

import NetworkStatus from "../Utils/NetworkStatus";
import ProtectedRoutes from "./ProtectedRoute";
import Hero from "../sections/Hero/heroSection";
import HeroSlider from "../sections/Hero/HeroSlider";
import AboutHero from "../Components/AboutUs/AboutHero";
import NotFound from "../Utils/notFound/NotFound";
import FeedbackSection from "../sections/FeedBacks/FeedbackSection";
import FeedbackStage from "../sections/FeedBacks/FeedbackComponents/FeedbackStage";


const AuthPage = lazy(() => import("../Pages/Auth/AuthPage"));
const Contact = lazy(() => import("../Pages/Contacts/Contact"));
const AboutUs = lazy(() => import("../Components/AboutUs/AboutUs"));
const EventsPage = lazy(() => import("../Pages/Events/EventsPage"));
const FeedbackPage = lazy(() => import("../Pages/FeedbackPage/FeedbackPage"));


const TripDetails = lazy(() =>
  import("../Components/trips/TripDetails")
);

const Packages = lazy(() =>
  import("../Components/Packages/Packages_1")
);
const Dashboard = lazy(() =>
  import("../Components/UserDashboard/Dashboard_1")
);

function LoadingFallback() {
  return (
    <div
      style={{
        minHeight: "50vh",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      Loading...
    </div>
  );
}

function Home() {
  return (
    <div className="landing-page">
      <NetworkStatus />
      <Navbar />
      <Hero />
      <Reveal><AboutHero /></Reveal>
      <Reveal><HeroSlider /></Reveal>
      <Reveal><FeedbackSection /></Reveal>
      <Footer />
    </div>
  );
}

export default function AppRoutes() {
  const location = useLocation();

  return (
    <Suspense fallback={<LoadingFallback />}>
      <div key={location.pathname} className="customer-route-enter">
      <Routes location={location}>
        {/* Public Routes */}
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<AuthPage />} />
        <Route path="/trip/:id" element={<TripDetails />} />
        <Route path="know-us" element={<AboutUs />} />
        <Route path="/events" element={<EventsPage />} />
        <Route path="/feedback" element={<FeedbackPage />} />
        <Route path="/feedback/check" element={<FeedbackStage />} />
         

        {/* Protected Routes: Logged-in users and admins */}
        <Route element={<ProtectedRoutes allowedRoles={["user", "admin"]} />}>
          <Route path="/contact-us" element={<Contact />} />
          <Route path="/package" element={<Packages />} />
          <Route path="user-dashboard" element={<Dashboard />} />
        </Route>


        {/* 404 Route */}
        <Route path="*" element={<NotFound />} />
      </Routes>
      </div>
    </Suspense>
  );
}