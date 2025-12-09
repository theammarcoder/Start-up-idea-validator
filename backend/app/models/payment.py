from pydantic import BaseModel, Field
from typing import Optional

class StripeSettingsInput(BaseModel):
    stripe_public_key: str = Field(min_length=1)
    stripe_secret_key: str = Field(min_length=1)

class Plan(BaseModel):
    id: str
    name: str
    price: int # In cents
    currency: str = "usd"
    interval: str # month, year, lifetime
    features: list[str]

class SubscriptionStatus(BaseModel):
    is_pro: bool = False
    plan_id: Optional[str] = None
    stripe_customer_id: Optional[str] = None
    stripe_subscription_id: Optional[str] = None
    period_end: Optional[int] = None
