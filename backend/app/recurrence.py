"""Monthly recurrence date math for recurring expenses.

Pure helpers with no external dependencies. A recurring template repeats on a
chosen ``day_of_month``; when that day exceeds the length of a given month
(e.g. the 31st in February) it clamps to the last day of that month.
"""

import calendar
import datetime


def _next_month(year: int, month: int) -> tuple[int, int]:
    if month == 12:
        return year + 1, 1
    return year, month + 1


def _clamp_day(year: int, month: int, day_of_month: int) -> datetime.date:
    last_day = calendar.monthrange(year, month)[1]
    return datetime.date(year, month, min(day_of_month, last_day))


def next_occurrence(day_of_month: int, on_or_after: datetime.date) -> datetime.date:
    """Return the first occurrence of ``day_of_month`` on or after ``on_or_after``.

    If this month's occurrence has already passed, roll to next month.
    """
    candidate = _clamp_day(on_or_after.year, on_or_after.month, day_of_month)
    if candidate >= on_or_after:
        return candidate
    year, month = _next_month(on_or_after.year, on_or_after.month)
    return _clamp_day(year, month, day_of_month)


def advance_month(d: datetime.date, day_of_month: int) -> datetime.date:
    """Return the next month's occurrence of ``day_of_month`` after ``d``."""
    year, month = _next_month(d.year, d.month)
    return _clamp_day(year, month, day_of_month)
