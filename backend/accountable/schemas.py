"""Pydantic request and response models with the field rules V1 and V2."""

from collections.abc import Callable
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from typing import Annotated, Literal
from urllib.parse import urlsplit

from email_validator import EmailNotValidError, validate_email
from pydantic import (
    AfterValidator,
    BaseModel,
    BeforeValidator,
    ConfigDict,
    Field,
    model_validator,
)

ContactStatus = Literal["lead", "qualified", "customer"]
Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
ActivityType = Literal["note", "call", "email", "stage_change"]
LoggedType = Literal["note", "call", "email"]

MAX_VALUE = Decimal(1000000000)

# Messages shown under a field. The frontend's Zod schemas use the same wording.
REQUIRED = {
    "name": "Enter a name",
    "organization_id": "Choose an organization",
    "stage": "Choose a stage",
    "value": "Enter a value",
    "type": "Choose a type",
    "description": "Enter a description",
    "occurred_at": "Enter a date and time",
}
INVALID = {
    "email": "Enter a valid email address",
    "website": "Enter a valid website, such as acme.com",
    "value": "Enter an amount of 0 or more, with at most 2 decimals",
    "probability": "Enter a whole number from 0 to 100",
    "stage": "Choose a stage",
    "status": "Choose a status",
    "type": "Choose note, call or email",
    "occurred_at": "Enter a valid date and time",
    "close_date": "Enter a valid date",
    "follow_up_date": "Enter a valid date",
    "organization_id": "Choose an organization",
    "main_contact_id": "Choose a contact",
    "contact_id": "Choose a contact",
    "deal_id": "Choose a deal",
    "index": "Enter a position of 0 or more",
}


def _required(field: str) -> Callable[[object], object]:
    def check(value: object) -> object:
        if value is None or (isinstance(value, str) and not value.strip()):
            raise ValueError(REQUIRED[field])
        return value.strip() if isinstance(value, str) else value

    return check


def _optional_text(value: object) -> object:
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


def _email(value: str | None) -> str | None:
    if value is None:
        return None
    try:
        return validate_email(value, check_deliverability=False).normalized
    except EmailNotValidError:
        raise ValueError(INVALID["email"]) from None


def _website(value: str | None) -> str | None:
    if value is None:
        return None
    url = value if "://" in value else f"https://{value}"
    parts = urlsplit(url)
    host = parts.hostname or ""
    if (
        parts.scheme not in ("http", "https")
        or " " in url
        or "." not in host
        or host.startswith(".")
        or host.endswith(".")
    ):
        raise ValueError(INVALID["website"])
    return url


def _money(value: object) -> object:
    if value is None or value == "":
        raise ValueError(REQUIRED["value"])
    try:  # Decimal("True") fails too, so booleans are rejected here
        amount = Decimal(str(value))
    except InvalidOperation:
        raise ValueError(INVALID["value"]) from None
    if (
        not amount.is_finite()
        or amount < 0
        or amount > MAX_VALUE
        or amount != amount.quantize(Decimal("0.01"))
    ):
        raise ValueError(INVALID["value"])
    return amount


def _probability(value: object) -> object:
    if value is None:
        return None
    if (
        isinstance(value, bool)
        or not isinstance(value, int | float)
        or value != int(value)
    ):
        raise ValueError(INVALID["probability"])
    if not 0 <= value <= 100:
        raise ValueError(INVALID["probability"])
    return int(value)


def _aware(value: datetime) -> datetime:
    """Datetimes without an offset are taken as the server's local time."""
    return value if value.tzinfo else value.astimezone()


OptionalText = Annotated[str | None, BeforeValidator(_optional_text)]
Email = Annotated[str | None, BeforeValidator(_optional_text), AfterValidator(_email)]
Website = Annotated[
    str | None, BeforeValidator(_optional_text), AfterValidator(_website)
]
Money = Annotated[Decimal | None, BeforeValidator(_money)]
Probability = Annotated[int | None, BeforeValidator(_probability)]
AwareDatetime = Annotated[datetime, AfterValidator(_aware)]

# Fields that may be left out of an update, but never sent as null or blank.
RequiredName = Annotated[str | None, BeforeValidator(_required("name"))]
RequiredDescription = Annotated[str | None, BeforeValidator(_required("description"))]
RequiredOrganization = Annotated[
    int | None, BeforeValidator(_required("organization_id"))
]
RequiredStage = Annotated[Stage | None, BeforeValidator(_required("stage"))]
RequiredActivityType = Annotated[LoggedType | None, BeforeValidator(_required("type"))]
RequiredOccurredAt = Annotated[
    AwareDatetime | None, BeforeValidator(_required("occurred_at"))
]


class Input(BaseModel):
    model_config = ConfigDict(extra="ignore")


# ---------- organizations ----------


class OrganizationCreate(Input):
    name: RequiredName
    website: Website = None
    industry: OptionalText = None
    notes: OptionalText = None


class OrganizationUpdate(Input):
    name: RequiredName = None
    website: Website = None
    industry: OptionalText = None
    notes: OptionalText = None


# ---------- contacts ----------


class ContactCreate(Input):
    name: RequiredName
    email: Email = None
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: int | None = None
    status: ContactStatus = "lead"


class ContactUpdate(Input):
    name: RequiredName = None
    email: Email = None
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: int | None = None
    status: ContactStatus | None = None


# ---------- deals ----------


class DealCreate(Input):
    name: RequiredName
    organization_id: RequiredOrganization
    main_contact_id: int | None = None
    stage: RequiredStage
    value: Money
    probability: Probability = None
    close_date: date | None = None
    closed_reason: OptionalText = None


class DealUpdate(Input):
    name: RequiredName = None
    organization_id: RequiredOrganization = None
    main_contact_id: int | None = None
    stage: RequiredStage = None
    value: Money = None
    probability: Probability = None
    close_date: date | None = None
    closed_reason: OptionalText = None


class DealMove(Input):
    stage: Stage
    index: int = Field(ge=0)
    closed_reason: OptionalText = None


# ---------- activities ----------


class ActivityCreate(Input):
    type: RequiredActivityType
    description: RequiredDescription
    occurred_at: RequiredOccurredAt
    contact_id: int | None = None
    deal_id: int | None = None
    follow_up_date: date | None = None
    follow_up_done: bool = False

    @model_validator(mode="after")
    def _one_subject(self) -> "ActivityCreate":
        if (self.contact_id is None) == (self.deal_id is None):
            raise ValueError("Log the activity on one contact or one deal")
        return self


class ActivityUpdate(Input):
    type: RequiredActivityType = None
    description: RequiredDescription = None
    occurred_at: RequiredOccurredAt = None
    follow_up_date: date | None = None
    follow_up_done: bool | None = None


# ---------- responses ----------


class Ref(BaseModel):
    id: int
    name: str


class Organization(BaseModel):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    contact_count: int
    open_deal_count: int
    open_value: float
    created_at: datetime
    updated_at: datetime


class Contact(BaseModel):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    organization_id: int | None
    organization_name: str | None
    status: ContactStatus
    created_at: datetime
    updated_at: datetime


class Deal(BaseModel):
    id: int
    name: str
    organization_id: int | None
    organization_name: str | None
    main_contact_id: int | None
    main_contact_name: str | None
    stage: Stage
    value: float
    probability: int
    expected_revenue: float
    close_date: date | None
    closed_reason: str | None
    position: int
    is_late: bool
    created_at: datetime
    updated_at: datetime


class Activity(BaseModel):
    id: int
    type: ActivityType
    description: str
    occurred_at: datetime
    contact_id: int | None
    contact_name: str | None
    deal_id: int | None
    deal_name: str | None
    subject_label: str
    follow_up_date: date | None
    follow_up_done: bool
    created_at: datetime
    updated_at: datetime


class OrganizationDetail(Organization):
    contacts: list[Contact]
    deals: list[Deal]


class ContactDetail(Contact):
    organization: Ref | None
    deals: list[Deal]
    timeline: list[Activity]


class DealDetail(Deal):
    timeline: list[Activity]


class DeleteImpact(BaseModel):
    name: str
    contacts: int = 0
    deals: int = 0
    activities: int = 0


class PipelineColumn(BaseModel):
    stage: Stage
    label: str
    count: int
    total_value: float
    expected_revenue: float
    deals: list[Deal]


class Pipeline(BaseModel):
    columns: list[PipelineColumn]
    open_count: int
    open_value: float
    open_expected_revenue: float
    late_count: int
