import os
import threading
import time

import torch
from transformers import AutoModelForCausalLM, AutoTokenizer


MODEL_ID = "Qwen/Qwen3-1.7B"


class QwenModel:
    def __init__(self) -> None:
        self.model_id = os.getenv("QWEN_MODEL_ID", MODEL_ID)
        if self.model_id != MODEL_ID:
            raise RuntimeError(
                f"Refusing to substitute model: expected {MODEL_ID}, got {self.model_id}"
            )
        self.tokenizer = None
        self.model = None
        self._generation_lock = threading.Lock()
        self.loaded_at: float | None = None

    def load(self) -> None:
        if self.model is not None:
            return

        self.tokenizer = AutoTokenizer.from_pretrained(
            MODEL_ID,
            trust_remote_code=False,
            local_files_only=False,
        )
        self.model = AutoModelForCausalLM.from_pretrained(
            MODEL_ID,
            trust_remote_code=False,
            local_files_only=False,
            dtype=torch.float16,
            low_cpu_mem_usage=True,
            attn_implementation="eager",
            device_map="cpu",
        )
        self.model.eval()
        self.loaded_at = time.time()

    def generate(
        self,
        messages: list[dict[str, str]],
        max_new_tokens: int = 192,
    ) -> tuple[str, float]:
        if self.tokenizer is None or self.model is None:
            raise RuntimeError("Model is not loaded")

        started = time.perf_counter()
        prompt = self.tokenizer.apply_chat_template(
            messages,
            tokenize=False,
            add_generation_prompt=True,
            enable_thinking=False,
        )
        inputs = self.tokenizer(prompt, return_tensors="pt").to("cpu")

        with self._generation_lock:
            with torch.inference_mode():
                output_ids = self.model.generate(
                    **inputs,
                    max_new_tokens=max_new_tokens,
                    do_sample=False,
                    temperature=None,
                    top_p=None,
                    eos_token_id=self.tokenizer.eos_token_id,
                    pad_token_id=self.tokenizer.eos_token_id,
                )

        prompt_length = inputs["input_ids"].shape[-1]
        new_ids = output_ids[0][prompt_length:]
        text = self.tokenizer.decode(new_ids, skip_special_tokens=True).strip()
        elapsed = time.perf_counter() - started
        return text, elapsed


qwen_model = QwenModel()
