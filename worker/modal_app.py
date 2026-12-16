"""Deploy the existing authenticated worker: modal deploy worker/modal_app.py."""
from pathlib import Path
import subprocess

import modal

HERE = Path(__file__).resolve().parent
app = modal.App('de-hoard-video-worker')

# Only these two public source files enter the build; no app/env files are uploaded.
image = (
    modal.Image.debian_slim(python_version='3.12')
    .apt_install('ffmpeg')
    .pip_install_from_requirements(str(HERE / 'requirements.txt'))
    .env({
        'WHISPER_MODEL': 'small',
        'HF_HOME': '/opt/huggingface',
        'VIDEO_JOB_TIMEOUT': '120',
    })
    .add_local_file(HERE / 'worker.py', '/opt/de-hoard/worker.py', copy=True)
    # Cache model weights in the image, before a reviewer makes the first request.
    .run_commands('python /opt/de-hoard/worker.py --warm')
)


@app.function(
    image=image,
    cpu=2,
    memory=4096,
    min_containers=0,
    max_containers=1,
    scaledown_window=60,
    timeout=300,
    secrets=[modal.Secret.from_name('de-hoard-video-worker')],
)
@modal.web_server(8765, startup_timeout=30)
def serve():
    # Handler enforces the shared bearer token, URL limits and one active job.
    subprocess.Popen([
        'python', '/opt/de-hoard/worker.py', '--host', '0.0.0.0', '--port', '8765',
    ])
