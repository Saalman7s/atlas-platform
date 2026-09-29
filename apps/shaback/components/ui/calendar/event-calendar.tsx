"use client"

// NOTE: Metronic's event-dialog.tsx (create/edit modal) is intentionally NOT
// copied here. Shaback already has a full-featured PostForm
// (frontend/app/(protected)/posts/components/post-form.tsx) with
// channel/media/hashtag fields that a generic event dialog can't replicate.
// Instead:
//   - clicking a post chip -> onEventClick -> router.push(`/posts/${event.id}/edit`)
//   - clicking an empty day/slot -> onSlotClick -> router.push(`/posts/create?date=...`)
// See vendor/metronic/.../components/ui/calendar/event-dialog.tsx for reference
// if a lightweight quick-view popover is ever wanted later.

import { useEffect, useMemo } from "react"
import { RiCalendarCheckLine } from "@remixicon/react"
import { addDays } from "date-fns"
import {
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
} from "lucide-react"

import { cn } from "@/lib/utils"
import {
  addJalaliDays,
  addJalaliMonths,
  formatJalali,
  isSameJalaliMonth,
  startOfJalaliWeek,
} from "@/lib/jalali-calendar-utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { CalendarEvent, CalendarView } from "./types"
import type { DayOccasion } from "./occasion-badge"
import { AgendaDaysToShow, EventGap, EventHeight, WeekCellsHeight } from "./constants"
import { AgendaView } from "./agenda-view"
import { CalendarDndProvider } from "./calendar-dnd-context"
import { DayView } from "./day-view"
import { MonthView } from "./month-view"
import { WeekView } from "./week-view"

export interface EventCalendarProps {
  events?: CalendarEvent[]
  onEventClick: (event: CalendarEvent) => void
  onSlotClick: (date: Date) => void
  onEventReschedule?: (event: CalendarEvent, newStart: Date, newEnd: Date) => void
  className?: string
  currentDate: Date
  onCurrentDateChange: (date: Date) => void
  view: CalendarView
  onViewChange: (view: CalendarView) => void
  getOccasionsForDay?: (day: Date) => DayOccasion[]
}

const VIEW_LABEL: Record<CalendarView, string> = {
  month: "ماهانه",
  week: "هفتگی",
  day: "روزانه",
  agenda: "لیست",
}

export function EventCalendar({
  events = [],
  onEventClick,
  onSlotClick,
  onEventReschedule,
  className,
  currentDate,
  onCurrentDateChange,
  view,
  onViewChange: setView,
  getOccasionsForDay,
}: EventCalendarProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        (e.target instanceof HTMLElement && e.target.isContentEditable)
      ) {
        return
      }

      switch (e.key.toLowerCase()) {
        case "m":
          setView("month")
          break
        case "w":
          setView("week")
          break
        case "d":
          setView("day")
          break
        case "a":
          setView("agenda")
          break
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [])

  const handlePrevious = () => {
    if (view === "month") {
      onCurrentDateChange(addJalaliMonths(currentDate, -1))
    } else if (view === "week") {
      onCurrentDateChange(addJalaliDays(currentDate, -7))
    } else if (view === "day") {
      onCurrentDateChange(addDays(currentDate, -1))
    } else if (view === "agenda") {
      onCurrentDateChange(addDays(currentDate, -AgendaDaysToShow))
    }
  }

  const handleNext = () => {
    if (view === "month") {
      onCurrentDateChange(addJalaliMonths(currentDate, 1))
    } else if (view === "week") {
      onCurrentDateChange(addJalaliDays(currentDate, 7))
    } else if (view === "day") {
      onCurrentDateChange(addDays(currentDate, 1))
    } else if (view === "agenda") {
      onCurrentDateChange(addDays(currentDate, AgendaDaysToShow))
    }
  }

  const handleToday = () => {
    onCurrentDateChange(new Date())
  }

  const handleEventUpdate = (updatedEvent: CalendarEvent) => {
    onEventReschedule?.(updatedEvent, updatedEvent.start, updatedEvent.end)
  }

  const viewTitle = useMemo(() => {
    if (view === "month") {
      return formatJalali(currentDate, "MMMM YYYY")
    }
    if (view === "week") {
      const start = startOfJalaliWeek(currentDate)
      const end = addJalaliDays(start, 6)
      if (isSameJalaliMonth(start, end)) {
        return formatJalali(start, "MMMM YYYY")
      }
      return `${formatJalali(start, "MMM")} - ${formatJalali(end, "MMM YYYY")}`
    }
    if (view === "day") {
      return formatJalali(currentDate, "dddd D MMMM YYYY")
    }
    if (view === "agenda") {
      const start = currentDate
      const end = addDays(currentDate, AgendaDaysToShow - 1)
      if (isSameJalaliMonth(start, end)) {
        return formatJalali(start, "MMMM YYYY")
      }
      return `${formatJalali(start, "MMM")} - ${formatJalali(end, "MMM YYYY")}`
    }
    return formatJalali(currentDate, "MMMM YYYY")
  }, [currentDate, view])

  return (
    <div
      className="flex flex-col rounded-lg border has-data-[slot=month-view]:flex-1"
      style={
        {
          "--event-height": `${EventHeight}px`,
          "--event-gap": `${EventGap}px`,
          "--week-cells-height": `${WeekCellsHeight}px`,
        } as React.CSSProperties
      }
    >
      <CalendarDndProvider onEventUpdate={handleEventUpdate}>
        <div className={cn("flex items-center justify-between p-2 sm:p-4", className)}>
          <div className="flex items-center gap-1 sm:gap-4">
            <Button
              variant="outline"
              className="max-[479px]:aspect-square max-[479px]:p-0!"
              onClick={handleToday}
            >
              <RiCalendarCheckLine
                className="min-[480px]:hidden"
                size={16}
                aria-hidden="true"
              />
              <span className="max-[479px]:sr-only">امروز</span>
            </Button>
            <div className="flex items-center sm:gap-2">
              {/* RTL: "previous" (earlier in time) visually points right, "next" points left */}
              <Button variant="ghost" size="icon" onClick={handlePrevious} aria-label="قبلی">
                <ChevronRightIcon size={16} aria-hidden="true" />
              </Button>
              <Button variant="ghost" size="icon" onClick={handleNext} aria-label="بعدی">
                <ChevronLeftIcon size={16} aria-hidden="true" />
              </Button>
            </div>
            <h2 className="text-sm font-semibold sm:text-lg md:text-xl">{viewTitle}</h2>
          </div>
          <div className="flex items-center gap-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-1.5 max-[479px]:h-8">
                  <span>{VIEW_LABEL[view]}</span>
                  <ChevronDownIcon className="-me-1 opacity-60" size={16} aria-hidden="true" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-32">
                <DropdownMenuItem onClick={() => setView("month")}>
                  ماهانه <DropdownMenuShortcut>M</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView("week")}>
                  هفتگی <DropdownMenuShortcut>W</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView("day")}>
                  روزانه <DropdownMenuShortcut>D</DropdownMenuShortcut>
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setView("agenda")}>
                  لیست <DropdownMenuShortcut>A</DropdownMenuShortcut>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              className="max-[479px]:aspect-square max-[479px]:p-0!"
              variant="mono"
              onClick={() => onSlotClick(new Date())}
            >
              <PlusIcon className="opacity-60 sm:-ms-1" size={16} aria-hidden="true" />
              <span className="max-sm:sr-only">پست جدید</span>
            </Button>
          </div>
        </div>

        <div className="flex flex-1 flex-col">
          {view === "month" && (
            <MonthView
              currentDate={currentDate}
              events={events}
              onEventSelect={onEventClick}
              onEventCreate={onSlotClick}
              getOccasionsForDay={getOccasionsForDay}
            />
          )}
          {view === "week" && (
            <WeekView
              currentDate={currentDate}
              events={events}
              onEventSelect={onEventClick}
              onEventCreate={onSlotClick}
            />
          )}
          {view === "day" && (
            <DayView
              currentDate={currentDate}
              events={events}
              onEventSelect={onEventClick}
              onEventCreate={onSlotClick}
            />
          )}
          {view === "agenda" && (
            <AgendaView currentDate={currentDate} events={events} onEventSelect={onEventClick} />
          )}
        </div>
      </CalendarDndProvider>
    </div>
  )
}
