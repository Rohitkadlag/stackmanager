from datetime import datetime, timedelta, timezone


def calculate_sla_deadline(
    start_time: datetime,
    business_hours: int,
    business_start_hour: int = 9,
    business_end_hour: int = 18,
    working_days: list[int] | None = None,
) -> datetime:
    """Calculate SLA deadline based on business hours.

    Args:
        start_time: When the SLA clock starts
        business_hours: Number of business hours for the SLA
        business_start_hour: Start of business day (default 9 AM)
        business_end_hour: End of business day (default 6 PM)
        working_days: Days of week that count (default Mon-Fri: [0,1,2,3,4])
    """
    if working_days is None:
        working_days = [0, 1, 2, 3, 4]  # Mon-Fri

    hours_per_day = business_end_hour - business_start_hour
    remaining_hours = business_hours
    current = start_time

    # If starting outside business hours, move to next business start
    if current.hour < business_start_hour or current.weekday() not in working_days:
        current = _next_business_start(current, business_start_hour, working_days)
    elif current.hour >= business_end_hour:
        current = _next_business_start(current + timedelta(days=1), business_start_hour, working_days)

    while remaining_hours > 0:
        if current.weekday() not in working_days:
            current = _next_business_start(current + timedelta(days=1), business_start_hour, working_days)
            continue

        hours_left_today = business_end_hour - current.hour
        if remaining_hours <= hours_left_today:
            current = current.replace(minute=0, second=0, microsecond=0) + timedelta(hours=remaining_hours)
            remaining_hours = 0
        else:
            remaining_hours -= hours_left_today
            current = _next_business_start(current + timedelta(days=1), business_start_hour, working_days)

    return current


def _next_business_start(
    dt: datetime,
    business_start_hour: int,
    working_days: list[int],
) -> datetime:
    result = dt.replace(hour=business_start_hour, minute=0, second=0, microsecond=0)
    while result.weekday() not in working_days:
        result += timedelta(days=1)
    return result


def is_sla_breached(deadline: datetime | None) -> bool:
    if deadline is None:
        return False
    return datetime.now(timezone.utc) > deadline
