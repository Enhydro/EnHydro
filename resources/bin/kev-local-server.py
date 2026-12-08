"""Serve an installed Kev checkpoint with its on-device Qwen base model."""

import argparse
import json
import os
from dataclasses import replace

import torch
import uvicorn

from kev.checkpoint import Checkpoint, LoadOptions
from kev.device import default_device
from kev.model import load_tokenizer, pad_id
from kev.serve import Server, app


# Below this much RAM a CPU-only machine loads Kev in BF16: the exact FP32 path peaks near
# 16 GB for Kev 4B alone, more than a 16 GB machine has beside its other models. A larger base
# raises the floor (cpu_exact_min_ram_gb).
CPU_EXACT_MIN_RAM_GB = 24
# Room beside the FP32 weights for the adapter, the tokenizer and the rest of the machine.
CPU_EXACT_HEADROOM_GB = 6


def cpu_exact_min_ram_gb(base):
    """RAM the exact FP32 path needs for this base: twice its BF16 weights plus headroom, never
    below CPU_EXACT_MIN_RAM_GB. Kev 4B stays at 24 GB; Kev 9B (19.3 GB of BF16) needs about 42."""
    try:
        with open(os.path.join(base, "model.safetensors.index.json"), encoding="utf-8") as handle:
            bf16_bytes = json.load(handle)["metadata"]["total_size"]
    except (OSError, ValueError, KeyError, TypeError):
        return CPU_EXACT_MIN_RAM_GB
    return max(CPU_EXACT_MIN_RAM_GB, 2 * bf16_bytes / 1024 ** 3 + CPU_EXACT_HEADROOM_GB)


def total_ram_gb():
    """Physical RAM in GB, or None where the platform does not say (then nothing changes)."""
    try:
        return os.sysconf("SC_PAGE_SIZE") * os.sysconf("SC_PHYS_PAGES") / 1024 ** 3
    except (AttributeError, ValueError, OSError):
        return None


def load_options(device, options, ram_gb, exact_min_ram_gb=CPU_EXACT_MIN_RAM_GB):
    """The load settings for this device; KEV_* variables still win where they are set.

    Upstream adapter merging loads the whole backbone in FP32 first, so a BF16 load keeps the
    adapter separate and is BF16 from the first allocation: always on CUDA, and on CPU when RAM
    is below exact_min_ram_gb (cpu_exact_min_ram_gb). Otherwise CPU keeps the exact FP32 path.
    """
    if device == "mps" and options.attn is None:
        options = replace(options, attn="sdpa")
    tight_cpu = device == "cpu" and ram_gb is not None and ram_gb < exact_min_ram_gb
    if options.dtype is None and (device != "cpu" or tight_cpu):
        options = replace(options, dtype=torch.bfloat16)
    if options.backend is None:
        options = replace(options, backend="auto")
    if (device == "cuda" or tight_cpu) and options.dtype is not torch.float32:
        options = replace(options, merge=False)
    return options


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--run", required=True)
    parser.add_argument("--port", type=int, required=True)
    args = parser.parse_args()

    base = os.environ["KEV_LOCAL_BASE"]
    checkpoint = Checkpoint(args.run)
    checkpoint.meta.base = base
    checkpoint.meta.base_revision = None
    preferred_device = os.environ.get("OFFGRID_KEV_DEVICE", "auto")
    available = {
        "cuda": torch.cuda.is_available(),
        "mps": torch.backends.mps.is_available(),
        "cpu": True,
    }
    requested_device = "mps" if preferred_device == "metal" else preferred_device
    device = requested_device if available.get(requested_device, False) else default_device()
    options = load_options(
        device, LoadOptions.from_env(), total_ram_gb(), cpu_exact_min_ram_gb(base)
    )
    if device == "cuda":
        free, total = torch.cuda.mem_get_info()
        print(f"[Kev] loading on CUDA: free={free // (1024 ** 2)} MiB, "
              f"total={total // (1024 ** 2)} MiB, dtype={options.dtype}, merge=False", flush=True)
    if device == "mps" and options.backend in ("auto", "mlx"):
        from kev.mlx_model import MLXDecisionModel, load_base, merge_lora

        # Kev's own MLX loader resolves the base as a Hub id; the app's base is a local folder.
        tokenizer = load_tokenizer(base)
        lm = load_base(base)
        merge_lora(lm, checkpoint.path, options.lora_scale)
        model = MLXDecisionModel(lm, pad_id(tokenizer), head_dim=checkpoint.meta.head_dim)
        model.head.load_state_dict(checkpoint.meta.head)
        model.eval()
        model.head.temperature = checkpoint.meta.temperature
    else:
        tokenizer, model = checkpoint.load(device, options)
    print(f"[Kev] loaded: device={device}, backend={options.backend}, "
          f"cuda_available={torch.cuda.is_available()}", flush=True)
    if device == "cpu":
        print("[Kev] WARNING: CPU inference; GPU acceleration is not active", flush=True)
    app.state.server = Server(checkpoint, tokenizer, model, device)
    uvicorn.run(app, host="127.0.0.1", port=args.port)


if __name__ == "__main__":
    main()
