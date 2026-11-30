import pytest
from pydantic import ValidationError

from app.schemas import ChatRequest, GenerateRequest


def test_chat_request_accepts_basic_message():
    request = ChatRequest(message="Show me hoodies")
    assert request.message == "Show me hoodies"
    assert request.history == []


def test_chat_request_rejects_empty_message():
    with pytest.raises(ValidationError):
        ChatRequest(message=" ")


def test_chat_request_rejects_overlong_message():
    with pytest.raises(ValidationError):
        ChatRequest(message="x" * 501)


def test_generate_request_bounds_tokens():
    with pytest.raises(ValidationError):
        GenerateRequest(messages=[{"role": "user", "content": "Hello"}], max_new_tokens=257)
