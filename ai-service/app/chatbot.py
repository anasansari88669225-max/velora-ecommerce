def validate_model_text(text: str) -> str:
    cleaned = text.strip()
    if not cleaned:
        raise ValueError("The model returned an empty response")
    if len(cleaned) > 4000:
        cleaned = cleaned[:4000]
    return cleaned
