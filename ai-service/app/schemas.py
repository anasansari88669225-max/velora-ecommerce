from typing import Literal

from pydantic import BaseModel, Field, field_validator


class ChatMessage(BaseModel):
    role: Literal["system", "assistant", "user"]
    content: str = Field(min_length=1, max_length=8000)


class GenerateRequest(BaseModel):
    messages: list[ChatMessage] = Field(min_length=1, max_length=12)
    max_new_tokens: int = Field(default=192, ge=1, le=256)


class GenerateResponse(BaseModel):
    text: str
    model: str
    elapsed_seconds: float


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=500)
    history: list[ChatMessage] = Field(default_factory=list, max_length=8)

    @field_validator("message")
    @classmethod
    def reject_blank_message(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("Message must not be blank")
        return value.strip()

