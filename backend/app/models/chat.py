from pydantic import BaseModel, Field
from typing import Optional

class SaveMessageInput(BaseModel):
    sessionId: str = Field(min_length=1, max_length=100)
    role: str = Field(pattern="^(user|assistant)$")
    content: str = Field(min_length=1)
    metadata: Optional[dict] = None

class GetMessagesQuery(BaseModel):
    sessionId: Optional[str] = None
    limit: Optional[int] = Field(default=50, ge=1, le=500)
