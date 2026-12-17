"""Opt-in Runpod GPU launch script for OpenPolyglot.

Nothing runs until you pass --launch. By default the script prints the
launch plan and exits, so it is safe to run locally without an account or key.

Usage:
    python runpod/launch.py              # print the launch plan (no key needed)
    python runpod/launch.py --check      # same, plus report SDK and key status
    export RUNPOD_API_KEY=...            # your own key, never committed
    python runpod/launch.py --launch     # rent one GPU instance (costs money)
    python runpod/launch.py --terminate <instance-id>   # stop an instance
"""

from __future__ import annotations

import argparse
import os
import sys

import runpod

RUNPOD_API_KEY = os.environ.get("RUNPOD_API_KEY", "").strip()
DEFAULT_IMAGE = "runpod/pytorch:2.4.0-py3.11-cuda12.4.1-devel-ubuntu22.04"
DEFAULT_GPU = "NVIDIA GeForce RTX 4090"
DEFAULT_NAME = "openpolyglot-tts"
DEFAULT_MODEL = "facebook/mms-tts-rus"
START_COMMAND = "pip install -r runpod/requirements.txt && python runpod/handler.py"


def build_instance_config(args: argparse.Namespace) -> dict:
    """Build the Runpod create_pod arguments for the OpenPolyglot worker."""
    return {
        "name": args.name,
        "image_name": args.image,
        "gpu_type_id": args.gpu,
        "gpu_count": 1,
        "container_disk_in_gb": 30,
        "ports": "8888/http",
        "env": {
            "OPENPOLYGLOT_TTS_MODEL": args.model,
            "OPENPOLYGLOT_START": "python runpod/handler.py",
        },
    }


def print_plan(args: argparse.Namespace) -> None:
    config = build_instance_config(args)
    print("OpenPolyglot Runpod launch plan (dry run, nothing is created)")
    print(f"  runpod SDK version : {runpod.__version__}")
    print(f"  API key in env     : {'set' if RUNPOD_API_KEY else 'not set (optional)'}")
    print(f"  name               : {config['name']}")
    print(f"  image              : {config['image_name']}")
    print(f"  GPU                : {config['gpu_type_id']} x {config['gpu_count']}")
    print(f"  disk               : {config['container_disk_in_gb']} GB")
    print(f"  TTS model          : {config['env']['OPENPOLYGLOT_TTS_MODEL']}")
    print(f"  start command      : {START_COMMAND}")
    print("Pass --launch with RUNPOD_API_KEY set to create this instance.")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="OpenPolyglot Runpod GPU launcher")
    parser.add_argument("--launch", action="store_true", help="create the GPU instance")
    parser.add_argument("--check", action="store_true", help="print SDK and key status")
    parser.add_argument("--terminate", metavar="INSTANCE_ID", help="terminate an instance")
    parser.add_argument("--name", default=DEFAULT_NAME)
    parser.add_argument("--image", default=DEFAULT_IMAGE)
    parser.add_argument("--gpu", default=DEFAULT_GPU)
    parser.add_argument("--model", default=DEFAULT_MODEL)
    args = parser.parse_args(argv)

    if args.terminate:
        if not RUNPOD_API_KEY:
            print("RUNPOD_API_KEY is not set. Export your key first.", file=sys.stderr)
            return 2
        runpod.api_key = RUNPOD_API_KEY
        runpod.terminate_pod(args.terminate)
        print(f"Terminated instance {args.terminate}.")
        return 0

    if not args.launch:
        print_plan(args)
        return 0

    if not RUNPOD_API_KEY:
        print(
            "RUNPOD_API_KEY is not set. Create a key in the Runpod console, "
            "export it, then run again.",
            file=sys.stderr,
        )
        return 2

    runpod.api_key = RUNPOD_API_KEY
    instance = runpod.create_pod(**build_instance_config(args))
    print(f"Created instance: {instance.get('id', instance)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
