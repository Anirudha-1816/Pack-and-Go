
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

import FeedbackStage from "./FeedbackComponents/FeedbackStage";
import { getFeedbackTrips } from "./services/feedbackService";
import useReducedMotion from "../../Components/Animations/useReducedMotion";

import "./FeedbackSectionModule.css";

// ---------------------------------------------
// Configuration
// ---------------------------------------------

const AUTO_SLIDE_MS = 12000;
const TRIP_LEAVE_MS = 350;
const DRAG_LIMIT = 80;
const DRAG_START_THRESHOLD = 5;

// ---------------------------------------------
// Responsive review slots
// ---------------------------------------------

function getMaxReviewSlots() {
  if (typeof window === "undefined") return 4;

  return window.innerWidth < 640 ? 2 : 4;
}

function useMaxReviewSlots() {
  const [maxSlots, setMaxSlots] = useState(getMaxReviewSlots);

  useEffect(() => {
    const handleResize = () => {
      setMaxSlots(getMaxReviewSlots());
    };

    window.addEventListener("resize", handleResize);

    return () => {
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  return maxSlots;
}

// ---------------------------------------------
// API response normalization
// ---------------------------------------------

function normalizeFeedbackTrips(response) {
  // Direct array response
  if (Array.isArray(response)) {
    return response;
  }

  // Common API response structures
  if (Array.isArray(response?.data)) {
    return response.data;
  }

  if (Array.isArray(response?.feedbacks)) {
    return response.feedbacks;
  }

  if (Array.isArray(response?.trips)) {
    return response.trips;
  }

  throw new Error("Invalid feedback response format");
}

// ---------------------------------------------
// Main component
// ---------------------------------------------

export default function FeedbackSection({
  onAddFeedback,
  onSeeAll,
  onTripClick,
}) {
  // -------------------------------------------
  // Data states
  // -------------------------------------------

  const [trips, setTrips] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  // -------------------------------------------
  // Slider states
  // -------------------------------------------

  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState("next");
  const [isSwitching, setIsSwitching] = useState(false);

  const switchTimer = useRef(null);

  // -------------------------------------------
  // Drag states
  // -------------------------------------------

  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  const dragStartX = useRef(0);
  const dragDistance = useRef(0);
  const pointerId = useRef(null);

  // Tracks actual dragging separately from pointer interaction
  const didDrag = useRef(false);

  // Prevents accidental trip clicks after dragging
  const suppressClick = useRef(false);

  // -------------------------------------------
  // Other hooks
  // -------------------------------------------

  const reducedMotion = useReducedMotion();
  const maxSlots = useMaxReviewSlots();

  // -------------------------------------------
  // Load feedbacks
  // -------------------------------------------

  const loadFeedbacks = useCallback(async () => {
    try {
      setIsLoading(true);
      setError("");

      const response = await getFeedbackTrips();

      const data = normalizeFeedbackTrips(response);

      setTrips(data);

      // Reset slider position after loading fresh data
      setCurrentIndex(0);
      setDirection("next");
      setIsSwitching(false);
    } catch (err) {
      console.error("Failed to load feedback:", err);

      setError(
        "We could not load the feedback right now. Please try again in a moment."
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFeedbacks();
  }, [loadFeedbacks]);

  // -------------------------------------------
  // Clear timers on unmount
  // -------------------------------------------

  useEffect(() => {
    return () => {
      clearTimeout(switchTimer.current);
    };
  }, []);

  // -------------------------------------------
  // Trip navigation
  // -------------------------------------------

  const changeTrip = useCallback(
    (nextIndex, nextDirection) => {
      if (
        isSwitching ||
        trips.length < 2 ||
        nextIndex === currentIndex ||
        nextIndex < 0 ||
        nextIndex >= trips.length
      ) {
        return;
      }

      // Clear any existing transition timer
      clearTimeout(switchTimer.current);

      setDirection(nextDirection);

      // Skip animations when reduced motion is preferred
      if (reducedMotion) {
        setCurrentIndex(nextIndex);
        return;
      }

      setIsSwitching(true);

      switchTimer.current = setTimeout(() => {
        setCurrentIndex(nextIndex);
        setIsSwitching(false);
        switchTimer.current = null;
      }, TRIP_LEAVE_MS);
    },
    [currentIndex, isSwitching, trips.length, reducedMotion]
  );

  function goNext() {
    if (trips.length < 2) return;

    changeTrip((currentIndex + 1) % trips.length, "next");
  }

  function goPrev() {
    if (trips.length < 2) return;

    changeTrip(
      (currentIndex - 1 + trips.length) % trips.length,
      "prev"
    );
  }

  function goTo(index) {
    if (index === currentIndex) return;

    changeTrip(
      index,
      index > currentIndex ? "next" : "prev"
    );
  }

  // -------------------------------------------
  // Pointer / drag handling
  // -------------------------------------------

  function handlePointerDown(event) {
    // Only handle primary pointer interactions
    if (!event.isPrimary) return;

    // Only allow left mouse button
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }

    if (isSwitching) return;

    dragStartX.current = event.clientX;
    dragDistance.current = 0;
    pointerId.current = event.pointerId;

    didDrag.current = false;
    suppressClick.current = false;

    setDragOffset(0);
    setIsDragging(true);

    // Capture pointer immediately so movement remains trackable
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event) {
    if (
      !isDragging ||
      pointerId.current !== event.pointerId
    ) {
      return;
    }

    const distance = event.clientX - dragStartX.current;

    dragDistance.current = distance;

    if (Math.abs(distance) > DRAG_START_THRESHOLD) {
      didDrag.current = true;
    }

    setDragOffset(distance);
  }

  function resetDrag() {
    setIsDragging(false);
    setDragOffset(0);

    dragDistance.current = 0;
    pointerId.current = null;
  }

  function handlePointerEnd(event) {
    if (
      !isDragging ||
      pointerId.current !== event.pointerId
    ) {
      return;
    }

    const distance = dragDistance.current;
    const wasDragging = didDrag.current;

    // Remember whether this interaction should suppress a click
    suppressClick.current = wasDragging;

    resetDrag();

    if (distance < -DRAG_LIMIT) {
      goNext();
    } else if (distance > DRAG_LIMIT) {
      goPrev();
    }
  }

  function handlePointerCancel(event) {
    if (pointerId.current !== event.pointerId) return;

    // Cancelled gestures should not trigger navigation
    suppressClick.current = false;
    didDrag.current = false;

    resetDrag();
  }

  // Prevent accidental click navigation after an actual drag
  function handleClickCapture(event) {
    if (!suppressClick.current) return;

    event.preventDefault();
    event.stopPropagation();

    suppressClick.current = false;
    didDrag.current = false;
  }

  const navigate = useNavigate()
  // -------------------------------------------
  // Current trip and conditions
  // -------------------------------------------

  const trip = trips[currentIndex];

  const hasManyTrips = trips.length > 1;

  const isEmpty = !isLoading && !error && trips.length === 0;

  const shouldShowAutoplay =
    hasManyTrips &&
    !isLoading &&
    !error &&
    !reducedMotion &&
    !isDragging &&
    !isSwitching &&
    !isHovered;

  // -------------------------------------------
  // Render
  // -------------------------------------------

  return (
    <section
      id="feedback"
      className={`fb-section ${isDragging ? "is-dragging" : ""}`}
    >
      {/* ---------------------------------- */}
      {/* Header */}
      {/* ---------------------------------- */}

      <header className="fb-header">
        <h2 className="fb-title">
          What&apos;s our users&apos; experience?
        </h2>

        <div className="fb-header-actions">
          {hasManyTrips && (
            <>
              <button
                type="button"
                className="fb-arrow"
                onClick={goPrev}
                disabled={isSwitching}
                aria-label="Previous trip"
              >
                ‹
              </button>

              <button
                type="button"
                className="fb-arrow"
                onClick={goNext}
                disabled={isSwitching}
                aria-label="Next trip"
              >
                ›
              </button>
            </>
          )}

          <button
            type="button"
            className="fb-add-btn"
            onClick={onAddFeedback}
          >
            Share your experience
          </button>
        </div>
      </header>

      {/* ---------------------------------- */}
      {/* Loading state */}
      {/* ---------------------------------- */}

      {isLoading && (
        <div className="fb-slider" aria-label="Loading feedback">
          <div className="fb-drag">
            <div className="fb-stage">
              <div className="fb-column">
                <div className="fb-skeleton fb-skeleton-review" />
                <div className="fb-skeleton fb-skeleton-review" />
              </div>

              <div className="fb-skeleton fb-skeleton-trip" />

              <div className="fb-column">
                <div className="fb-skeleton fb-skeleton-review" />
                <div className="fb-skeleton fb-skeleton-review" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------------------------- */}
      {/* Error state */}
      {/* ---------------------------------- */}

      {!isLoading && error && (
        <div className="fb-message" role="alert">
          <p>{error}</p>

          <button
            type="button"
            className="fb-see-all"
            onClick={loadFeedbacks}
          >
            Try again
          </button>
        </div>
      )}

      {/* ---------------------------------- */}
      {/* Empty state */}
      {/* ---------------------------------- */}

      {isEmpty && (
        <p className="fb-message" role="status">
          No reviews yet. Be the first to share your experience!
        </p>
      )}

      {/* ---------------------------------- */}
      {/* Trip slider */}
      {/* ---------------------------------- */}

      {!isLoading && !error && trip && (
        <div
          className="fb-slider"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerCancel}
          onClickCapture={handleClickCapture}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          style={{
            cursor: isDragging ? "grabbing" : undefined,
          }}
        >
          <div
            className={`fb-drag ${isDragging ? "is-dragging" : ""}`}
            style={{
              transform: `translateX(${dragOffset * 0.5}px)`,
              transition: isDragging ? "none" : undefined,
            }}
          >
            <FeedbackStage
              key={`${trip.id}-${maxSlots}`}
              trip={trip}
              maxSlots={maxSlots}
              direction={direction}
              isLeaving={isSwitching}
              reducedMotion={reducedMotion}
              onTripClick={onTripClick}
            />
          </div>
        </div>
      )}

      {/* ---------------------------------- */}
      {/* Footer */}
      {/* ---------------------------------- */}

      <footer className="fb-footer">
        {/* Autoplay progress */}
        <div className="fb-progress">
          {shouldShowAutoplay && (
            <span
              key={currentIndex}
              className="fb-progress-fill"
              style={{
                animationDuration: `${AUTO_SLIDE_MS}ms`,
              }}
              onAnimationEnd={goNext}
            />
          )}
        </div>

        <div className="fb-footer-row">
          {/* Trip navigation dots */}
          <div className="fb-dots">
            {hasManyTrips &&
              trips.map((item, index) => (
                <button
                  type="button"
                  key={item.id}
                  className={
                    index === currentIndex
                      ? "fb-dot is-active"
                      : "fb-dot"
                  }
                  onClick={() => goTo(index)}
                  disabled={isSwitching}
                  aria-label={`Show feedback for ${item.destination}`}
                  aria-current={
                    index === currentIndex ? "true" : undefined
                  }
                />
              ))}
          </div>

          {/* See all feedback */}
          <button
            type="button"
            className="fb-see-all"
            onClick={()=>{

              navigate('/feedback')
          
              onSeeAll()

            } }
          >
            See all 
          </button>
        </div>
      </footer>
    </section>
  );
}
