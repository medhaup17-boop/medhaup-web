"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";

// Draft examples, not collected student testimonials. Keep the disclosure visible
// until these are replaced with genuine reviews and approved attribution.
const REVIEWS = [
  {
    name: "Srija Banerjee",
    quote:
      "Bengali and English explanations make ANM/GNM Biology much clearer. The recorded classes are helpful for revision.",
  },
  {
    name: "Moumita Das",
    quote:
      "The chapter-wise MCQs help me practise regularly for ANM/GNM and spot the topics I need to work on.",
  },
  {
    name: "Ananya Roy",
    quote:
      "ANM/GNM mock tests help me practise time management and review mistakes before my next study session.",
  },
  {
    name: "Debolina Ghosh",
    quote:
      "The ANM/GNM notes are easy to follow and keep my revision organised alongside the live classes.",
  },
  {
    name: "Priyanka Dutta",
    quote:
      "Practising ANM/GNM previous-year questions helps me understand question patterns and focus on the topics I need to revise.",
  },
  {
    name: "Tanushree Sen",
    quote:
      "The live classes and doubt support make difficult ANM/GNM concepts easier to follow during my preparation.",
  },
];

export default function StudentReviews() {
  const trackRef = useRef<HTMLUListElement>(null);
  const [pagination, setPagination] = useState({ start: 0, perPage: 3 });
  const pageCount = Math.ceil(REVIEWS.length / pagination.perPage);
  const currentPage = Math.min(
    pageCount - 1,
    Math.round(pagination.start / pagination.perPage),
  );

  function syncPagination() {
    const track = trackRef.current;
    if (!track) return;

    const styles = getComputedStyle(track);
    const perPage = Number(styles.getPropertyValue("--reviews-per-page")) || 1;
    const firstCard = track.firstElementChild as HTMLElement | null;
    if (!firstCard) return;

    const step =
      firstCard.getBoundingClientRect().width + parseFloat(styles.columnGap);
    const start = Math.max(
      0,
      Math.min(REVIEWS.length - perPage, Math.round(track.scrollLeft / step)),
    );

    setPagination((previous) =>
      previous.start === start && previous.perPage === perPage
        ? previous
        : { start, perPage },
    );
  }

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const observer = new ResizeObserver(syncPagination);
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  function goToPage(page: number) {
    const track = trackRef.current;
    if (!track) return;

    const targetPage = Math.max(0, Math.min(pageCount - 1, page));
    const firstCard = track.firstElementChild as HTMLElement;
    const targetCard = track.children[
      targetPage * pagination.perPage
    ] as HTMLElement;
    track.scrollTo({
      left: targetCard.offsetLeft - firstCard.offsetLeft,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const destinations: Record<string, number> = {
      ArrowLeft: currentPage - 1,
      ArrowRight: currentPage + 1,
      Home: 0,
      End: pageCount - 1,
    };
    if (!(event.key in destinations)) return;
    event.preventDefault();
    goToPage(destinations[event.key]);
  }

  const arrowClassName =
    "inline-flex h-11 w-11 items-center justify-center rounded-full text-navy/70 transition-colors hover:bg-orange/15 hover:text-navy focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent motion-reduce:transition-none";

  return (
    <section
      id="student-reviews"
      aria-labelledby="student-reviews-heading"
      className="scroll-mt-24 bg-cream pb-16 pt-12 sm:pb-20 sm:pt-16 lg:pb-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2
          id="student-reviews-heading"
          className="font-heading text-center text-2xl font-bold leading-tight tracking-tight text-navy sm:text-3xl lg:text-[2rem]"
        >
          What ANM/GNM Students Say About medhaup
        </h2>

        <div
          role="group"
          aria-roledescription="carousel"
          aria-label="ANM/GNM student reviews"
          className="mt-8 grid grid-cols-[2.75rem_minmax(0,1fr)_2.75rem] items-center gap-x-1 sm:mt-12 sm:gap-x-2"
        >
          <ul
            id="student-review-cards"
            ref={trackRef}
            tabIndex={0}
            aria-label="Review cards. Use the left and right arrow keys to browse."
            onScroll={syncPagination}
            onKeyDown={handleKeyDown}
            className="relative col-span-3 row-start-1 grid snap-x snap-mandatory auto-cols-[100%] grid-flow-col gap-6 overflow-x-auto overscroll-x-contain scroll-px-2 rounded-xl p-2 [--reviews-per-page:1] [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy sm:auto-cols-[calc((100%-1.5rem)/2)] sm:[--reviews-per-page:2] lg:col-span-1 lg:col-start-2 lg:auto-cols-[calc((100%-3rem)/3)] lg:[--reviews-per-page:3] [&::-webkit-scrollbar]:hidden"
          >
            {REVIEWS.map((review, index) => (
              <li
                key={review.name}
                className={`flex min-w-0 rounded-xl border border-navy/8 bg-white shadow-[0_2px_10px_rgba(26,12,112,0.10)] ${index % pagination.perPage === 0 ? "snap-start" : "snap-none"}`}
              >
                <figure className="flex min-h-68 flex-1 flex-col p-6 sm:p-7">
                  <div
                    className="flex gap-1 text-orange"
                    role="img"
                    aria-label="five-star rating"
                  >
                    {Array.from({ length: 5 }, (_, star) => (
                      <Star
                        key={star}
                        size={20}
                        fill="currentColor"
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <blockquote className="mt-5 text-base leading-7 text-navy/65">
                    <p>{review.quote}</p>
                  </blockquote>
                  <figcaption className="mt-auto pt-8 text-base font-semibold text-navy">
                    {review.name}
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>

          <button
            type="button"
            aria-label="Previous reviews"
            aria-controls="student-review-cards"
            disabled={pagination.start === 0}
            onClick={() => goToPage(currentPage - 1)}
            className={`${arrowClassName} col-start-1 row-start-2 mt-3 lg:row-start-1 lg:mt-0`}
          >
            <ChevronLeft size={24} aria-hidden="true" />
          </button>
          <div
            className="col-start-2 row-start-2 mt-3 flex flex-wrap justify-center"
            role="group"
            aria-label="Review pages"
          >
            {Array.from({ length: pageCount }, (_, page) => (
              <button
                key={page}
                type="button"
                aria-label={`Show review page ${page + 1} of ${pageCount}`}
                aria-current={currentPage === page ? "true" : undefined}
                aria-controls="student-review-cards"
                onClick={() => goToPage(page)}
                className="grid h-11 w-8 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-navy"
              >
                <span
                  className={`h-2 w-2 rounded-full ${currentPage === page ? "bg-navy" : "bg-navy/20"}`}
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Next reviews"
            aria-controls="student-review-cards"
            disabled={pagination.start + pagination.perPage >= REVIEWS.length}
            onClick={() => goToPage(currentPage + 1)}
            className={`${arrowClassName} col-start-3 row-start-2 mt-3 lg:row-start-1 lg:mt-0`}
          >
            <ChevronRight size={24} aria-hidden="true" />
          </button>
        </div>
        <p
          role="status"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
        >
          Reviews {pagination.start + 1} to{" "}
          {Math.min(pagination.start + pagination.perPage, REVIEWS.length)} of{" "}
          {REVIEWS.length}
        </p>
      </div>
    </section>
  );
}
