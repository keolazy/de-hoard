"""Bounded local video transcription worker. See README.md for startup."""
import argparse
import hmac
import ipaddress
import json
import os
from pathlib import Path
import re
import socket
import subprocess
import sys
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit, urlunsplit

MAX_SECONDS = 180
MAX_BYTES = 50 * 1024 * 1024
MAX_TEXT = 20000
# Hosted HTTP platforms can have a shorter request deadline than local development.
JOB_TIMEOUT = min(240, max(30, int(os.environ.get('VIDEO_JOB_TIMEOUT', '240'))))
ALLOWED_EXTRACTORS = ['instagram', 'tiktok', r'vm\.tiktok']
BUSY = threading.BoundedSemaphore(1)
RETRIEVAL_ERROR = 'Could not retrieve this video. It may be private, removed, require login, or be blocked by the platform.'


def validate_url(value):
    if not isinstance(value, str) or len(value) > 2048:
        raise ValueError('Paste a public Instagram Reel or TikTok video URL.')
    url = urlsplit(value.strip())
    if (url.scheme != 'https' or url.username or url.password or
            url.port not in (None, 443) or '\\' in value):
        raise ValueError('Use an HTTPS video link without credentials or a custom port.')
    host = url.hostname
    instagram = host in ('instagram.com', 'www.instagram.com')
    tiktok = host in ('tiktok.com', 'www.tiktok.com', 'm.tiktok.com')
    short = host in ('vm.tiktok.com', 'vt.tiktok.com')
    valid = (instagram and re.fullmatch(r'/(?:reel|reels|p)/[A-Za-z0-9_-]+/?', url.path) or
             tiktok and re.fullmatch(r'/(?:@[^/\s]+/video/\d+|t/[A-Za-z0-9_-]+)/?', url.path) or
             short and re.fullmatch(r'/[A-Za-z0-9_-]+/?', url.path))
    if not valid:
        raise ValueError('Paste a public Instagram Reel or TikTok video URL.')
    # Tracking parameters are unnecessary for retrieval; never pass them downstream.
    return urlunsplit(('https', host, url.path, '', ''))


def require_public_address(value):
    address = ipaddress.ip_address(value)
    if isinstance(address, ipaddress.IPv6Address) and address.ipv4_mapped:
        address = address.ipv4_mapped
    if not address.is_global:
        raise ValueError('Private network destinations are not allowed.')


def guard_outbound_connections():
    """Runs only in isolated job processes, covering DNS results and redirects."""
    connect = socket.socket.connect
    connect_ex = socket.socket.connect_ex

    def guarded(original):
        def call(sock, address):
            if sock.family in (socket.AF_INET, socket.AF_INET6):
                require_public_address(address[0])
            return original(sock, address)
        return call

    socket.socket.connect = guarded(connect)
    socket.socket.connect_ex = guarded(connect_ex)


def check_duration(seconds):
    if seconds is not None and (seconds <= 0 or seconds > MAX_SECONDS):
        raise ValueError('Video must be no longer than 3 minutes for now.')


def build_result(url, metadata, segments, language, duration):
    check_duration(duration)
    text = ' '.join(s['text'].strip() for s in segments if s['text'].strip())
    if not text:
        raise ValueError('No clear speech was found in this video.')
    if len(text) > MAX_TEXT:
        raise ValueError('The video transcript is too long to process.')
    return {
        'schemaVersion': 1, 'kind': 'video_transcript', 'text': text,
        'language': language, 'durationSeconds': duration, 'segments': segments,
        'source': {
            'url': url, 'creator': str(metadata.get('uploader') or '')[:200],
            'title': str(metadata.get('title') or '')[:500],
            'description': str(metadata.get('description') or '')[:2000],
        },
    }


def download_media(url, directory):
    from yt_dlp import YoutubeDL

    def progress(data):
        if data.get('downloaded_bytes', 0) > MAX_BYTES:
            raise ValueError('Video exceeds the 50 MB limit.')

    def duration_filter(info, *, incomplete=False):
        check_duration(info.get('duration'))
        return None

    options = {
        'format': 'bestaudio[protocol=https]/best[protocol=https]',
        'outtmpl': str(Path(directory, 'source.%(ext)s')),
        'noplaylist': True, 'max_filesize': MAX_BYTES,
        'socket_timeout': 15, 'retries': 0, 'fragment_retries': 0,
        'quiet': True, 'no_warnings': True, 'cachedir': False,
        'progress_hooks': [progress], 'match_filter': duration_filter,
        'allowed_extractors': ALLOWED_EXTRACTORS,
    }
    with YoutubeDL(options) as downloader:
        metadata = downloader.extract_info(url, download=False)
        if not metadata or metadata.get('_type') in ('playlist', 'multi_video'):
            raise ValueError('Please use a link to one video.')
        downloader.process_info(metadata)
        media = Path(downloader.prepare_filename(metadata))
    if not media.is_file() or media.stat().st_size > MAX_BYTES:
        raise ValueError('Could not download video audio within the 50 MB limit.')
    return media, metadata


def transcribe_job(url, directory):
    # Third-party packages are only needed for an actual job, not the HTTP server/tests.
    from faster_whisper import WhisperModel

    guard_outbound_connections()
    media, metadata = download_media(url, directory)

    # Decode local files only; embedded media URLs cannot make ffmpeg access the network.
    audio = Path(directory, 'audio.wav')
    subprocess.run([
        'ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error',
        '-protocol_whitelist', 'file,pipe', '-i', str(media),
        '-t', str(MAX_SECONDS + 1), '-vn', '-ac', '1', '-ar', '16000', str(audio),
    ], check=True, timeout=30, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    import wave
    with wave.open(str(audio)) as wav:
        duration = wav.getnframes() / wav.getframerate()
    check_duration(duration)
    model = WhisperModel(os.environ.get('WHISPER_MODEL', 'small'), device='cpu', compute_type='int8')
    speech, info = model.transcribe(str(audio), beam_size=5, vad_filter=True)
    segments = [
        {'startSeconds': segment.start, 'endSeconds': min(segment.end, duration), 'text': segment.text.strip()}
        for segment in speech if segment.text.strip()
    ]
    return build_result(url, metadata, segments, info.language, duration)


def run_job(url):
    url = validate_url(url)
    # Parent owns the temporary directory so it is removed even after killing a timed-out job.
    with tempfile.TemporaryDirectory(prefix='de-hoard-') as directory:
        try:
            process = subprocess.run(
                [sys.executable, str(Path(__file__).resolve()), '--job', url, directory],
                timeout=JOB_TIMEOUT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
            )
        except subprocess.TimeoutExpired as error:
            raise ValueError('Video processing timed out. Please try a shorter video.') from error
        error_path = Path(directory, 'error.json')
        if process.returncode:
            if error_path.is_file():
                raise ValueError(json.loads(error_path.read_text())['error'])
            raise ValueError(RETRIEVAL_ERROR)
        return json.loads(Path(directory, 'result.json').read_text())


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_args):
        pass  # Do not log saved URLs, transcripts, or authorization headers.

    def respond(self, status, payload):
        body = json.dumps(payload).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        self.respond(200 if self.path == '/health' else 404,
                     {'ok': True} if self.path == '/health' else {'error': 'Not found'})

    def do_POST(self):
        if self.path != '/transcribe':
            return self.respond(404, {'error': 'Not found'})
        # This API is server-to-server. A website may not drive the local worker.
        if self.headers.get('Origin') or self.headers.get('Sec-Fetch-Site'):
            return self.respond(403, {'error': 'Browser requests are not allowed.'})
        token = self.server.worker_token
        if token and not hmac.compare_digest(self.headers.get('Authorization', ''), f'Bearer {token}'):
            return self.respond(401, {'error': 'Invalid worker token.'})
        if not token:
            if self.headers.get('Host') not in (f'127.0.0.1:{self.server.server_port}', f'localhost:{self.server.server_port}'):
                return self.respond(403, {'error': 'Invalid local worker host.'})
        if not BUSY.acquire(blocking=False):
            return self.respond(429, {'error': 'Video worker is busy. Please try again shortly.'})
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if not 0 < length <= 4096:
                return self.respond(413, {'error': 'Invalid request size.'})
            self.connection.settimeout(10)
            data = json.loads(self.rfile.read(length))
            if not isinstance(data, dict):
                raise ValueError('Expected a video URL.')
            result = run_job(data.get('url'))
            self.respond(200, result)
        except (ValueError, TimeoutError) as error:
            self.respond(422, {'error': str(error)[:300]})
        except Exception:
            self.respond(500, {'error': 'Video processing failed. Check worker dependencies and try again.'})
        finally:
            BUSY.release()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--host', default='127.0.0.1')
    parser.add_argument('--port', type=int, default=8765)
    parser.add_argument('--job', nargs=2, metavar=('URL', 'DIRECTORY'))
    parser.add_argument('--warm', action='store_true')
    args = parser.parse_args()
    if args.warm:
        from faster_whisper import WhisperModel
        WhisperModel(os.environ.get('WHISPER_MODEL', 'small'), device='cpu', compute_type='int8')
        print('Whisper model ready.')
        return
    if args.job:
        url, directory = args.job
        try:
            result = transcribe_job(validate_url(url), directory)
            Path(directory, 'result.json').write_text(json.dumps(result))
        except ValueError as error:
            Path(directory, 'error.json').write_text(json.dumps({'error': str(error)[:300]}))
            sys.exit(1)
        except Exception:
            # Never return raw yt-dlp errors with signed CDN URLs to the browser.
            Path(directory, 'error.json').write_text(json.dumps({'error': RETRIEVAL_ERROR}))
            sys.exit(1)
        return
    token = os.environ.get('VIDEO_WORKER_TOKEN', '')
    if args.host not in ('127.0.0.1', 'localhost') and not token:
        parser.error('VIDEO_WORKER_TOKEN is required when binding beyond localhost.')
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    server.worker_token = token
    print(f'Video worker listening at http://{args.host}:{args.port}', flush=True)
    server.serve_forever()


if __name__ == '__main__':
    main()
