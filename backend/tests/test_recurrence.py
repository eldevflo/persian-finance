"""Unit tests for the monthly recurrence date helpers."""

import datetime

from app.recurrence import advance_month, next_occurrence


def test_next_occurrence_this_month_when_day_not_passed():
    # Day 15 is still ahead of the 10th → stays in the same month.
    result = next_occurrence(15, datetime.date(2026, 1, 10))
    assert result == datetime.date(2026, 1, 15)


def test_next_occurrence_same_day_is_included():
    # On_or_after exactly on the target day counts as due today.
    result = next_occurrence(15, datetime.date(2026, 1, 15))
    assert result == datetime.date(2026, 1, 15)


def test_next_occurrence_rolls_to_next_month_when_day_passed():
    result = next_occurrence(15, datetime.date(2026, 1, 20))
    assert result == datetime.date(2026, 2, 15)


def test_next_occurrence_clamps_day_to_short_month():
    # Day 31 in February clamps to the 28th (non-leap 2026).
    result = next_occurrence(31, datetime.date(2026, 2, 1))
    assert result == datetime.date(2026, 2, 28)


def test_next_occurrence_year_rollover():
    result = next_occurrence(10, datetime.date(2026, 12, 20))
    assert result == datetime.date(2027, 1, 10)


def test_advance_month_simple():
    result = advance_month(datetime.date(2026, 1, 15), 15)
    assert result == datetime.date(2026, 2, 15)


def test_advance_month_clamps_day():
    # From a clamped Jan 31, the next month (Feb) clamps to the 28th.
    result = advance_month(datetime.date(2026, 1, 31), 31)
    assert result == datetime.date(2026, 2, 28)


def test_advance_month_restores_full_day_after_short_month():
    # From Feb 28 (clamped), advancing with day 31 gives March 31.
    result = advance_month(datetime.date(2026, 2, 28), 31)
    assert result == datetime.date(2026, 3, 31)


def test_advance_month_year_rollover():
    result = advance_month(datetime.date(2026, 12, 10), 10)
    assert result == datetime.date(2027, 1, 10)
