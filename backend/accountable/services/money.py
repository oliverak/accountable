"""Money is stored as integer cents and crosses the API as dollars (rule C6 lives here too)."""

from decimal import ROUND_HALF_UP, Decimal


def to_cents(dollars: Decimal | float) -> int:
    return int(
        (Decimal(str(dollars)) * 100).quantize(Decimal(1), rounding=ROUND_HALF_UP)
    )


def to_dollars(cents: int) -> float:
    return cents / 100


def expected_cents(value_cents: int, probability: int) -> int:
    """Expected revenue of one deal in cents: value x probability / 100, rounded half up."""
    return (value_cents * probability + 50) // 100
