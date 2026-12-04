"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, ChevronRight } from "lucide-react";
import clsx from "clsx";
import { COURSE_CATEGORIES } from "./course-menu-data";

export default function CourseMegaMenu({ pathname }: { pathname: string }) {
  const currentCategory = COURSE_CATEGORIES.findIndex((category) =>
    category.courses.some((course) => course.href === pathname),
  );
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(Math.max(0, currentCategory));
  const rootRef = useRef<HTMLLIElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tabsRef = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !rootRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    }
    function handleKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }
    const desktop = window.matchMedia("(min-width: 1280px)");
    function handleBreakpoint() {
      if (!desktop.matches) setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    desktop.addEventListener("change", handleBreakpoint);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      desktop.removeEventListener("change", handleBreakpoint);
    };
  }, [open]);

  function handleCategoryKey(
    event: KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    let next = index;
    if (event.key === "ArrowDown")
      next = (index + 1) % COURSE_CATEGORIES.length;
    else if (event.key === "ArrowUp")
      next = (index - 1 + COURSE_CATEGORIES.length) % COURSE_CATEGORIES.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = COURSE_CATEGORIES.length - 1;
    else return;
    event.preventDefault();
    setSelected(next);
    tabsRef.current[next]?.focus();
  }

  return (
    <li
      ref={rootRef}
      className="ml-2"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls="course-mega-menu"
        onClick={() => setOpen((previous) => !previous)}
        className={clsx(
          "flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange",
          open || currentCategory >= 0
            ? "bg-orange text-navy"
            : "bg-orange/10 text-white hover:bg-orange/20",
        )}
      >
        All Courses
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={clsx(
            "transition-transform motion-reduce:transition-none",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <>
          {createPortal(
            <div
              aria-hidden="true"
              className="fixed inset-0 z-40 bg-navy/25"
            />,
            document.body,
          )}
          <div
            id="course-mega-menu"
            className="absolute left-1/2 top-[calc(100%+0.75rem)] z-50 grid max-h-[calc(100dvh-7rem)] w-[calc(100vw-3rem)] max-w-7xl -translate-x-1/2 grid-cols-[18rem_minmax(0,1fr)] overflow-y-auto overscroll-contain rounded-2xl border border-navy/10 bg-white text-navy shadow-2xl shadow-navy/20"
          >
            <div className="border-r border-navy/10 bg-cream py-6">
              <p className="px-7 pb-5 text-xs font-bold uppercase tracking-widest text-navy/50">
                Explore our courses
              </p>
              <div
                role="tablist"
                aria-label="Course categories"
                aria-orientation="vertical"
              >
                {COURSE_CATEGORIES.map((category, index) => (
                  <button
                    key={category.id}
                    ref={(element) => {
                      tabsRef.current[index] = element;
                    }}
                    id={`course-category-${category.id}`}
                    role="tab"
                    type="button"
                    aria-selected={selected === index}
                    aria-controls={`course-panel-${category.id}`}
                    tabIndex={selected === index ? 0 : -1}
                    onClick={() => setSelected(index)}
                    onKeyDown={(event) => handleCategoryKey(event, index)}
                    className={clsx(
                      "flex min-h-24 w-full items-center gap-3 border-l-[3px] px-6 py-5 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-navy",
                      selected === index
                        ? "border-orange bg-orange/10"
                        : "border-transparent hover:bg-navy/5",
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="font-heading block text-base font-bold">
                        {category.label}
                      </span>
                      <span className="mt-2 block text-xs leading-5 text-navy/60">
                        {category.summary}
                      </span>
                    </span>
                    <ChevronRight
                      size={16}
                      aria-hidden="true"
                      className={
                        selected === index ? "text-orange-dark" : "text-navy/30"
                      }
                    />
                  </button>
                ))}
              </div>
            </div>

            {COURSE_CATEGORIES.map((category, index) => (
              <div
                key={category.id}
                id={`course-panel-${category.id}`}
                role="tabpanel"
                aria-labelledby={`course-category-${category.id}`}
                hidden={selected !== index}
                className="p-8"
              >
                <h2 className="font-heading text-xl font-bold">
                  {category.label}
                </h2>
                <p className="mt-2 text-sm leading-6 text-navy/60">
                  {category.description}
                </p>
                <ul className="mt-7 grid grid-cols-3 gap-4">
                  {category.courses.map((course) => (
                    <li key={course.href}>
                      <Link
                        href={course.href}
                        onClick={() => setOpen(false)}
                        aria-current={
                          pathname === course.href ? "page" : undefined
                        }
                        className={clsx(
                          "group/course relative flex h-full min-h-32 items-start gap-3 rounded-xl border p-4 transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-navy",
                          pathname === course.href
                            ? "border-orange bg-orange/5"
                            : "border-navy/10 bg-white hover:border-orange/60 hover:bg-cream",
                        )}
                      >
                        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-orange/10 text-orange-dark">
                          <course.icon
                            size={24}
                            strokeWidth={1.7}
                            aria-hidden="true"
                          />
                        </span>
                        <span className="min-w-0 pr-1">
                          <span className="font-heading block text-sm font-bold leading-5">
                            {course.label}
                          </span>
                          <span className="mt-2 block text-xs leading-5 text-navy/60">
                            {course.description}
                          </span>
                        </span>
                        <ArrowUpRight
                          size={14}
                          aria-hidden="true"
                          className="absolute bottom-3 right-3 text-navy/30 transition-colors group-hover/course:text-orange-dark"
                        />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}
    </li>
  );
}
