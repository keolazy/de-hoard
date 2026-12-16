import json
import tempfile
import unittest
import threading
import urllib.request
import urllib.error
from pathlib import Path
from unittest.mock import patch
from types import SimpleNamespace
from importlib.util import find_spec

import worker


class VideoWorkerTests(unittest.TestCase):
    @unittest.skipUnless(find_spec('yt_dlp'), 'Run with pinned worker dependencies for extractor integration test')
    def test_retrieval_supports_platform_share_links(self):
        from yt_dlp import YoutubeDL
        with YoutubeDL({'quiet': True, 'allowed_extractors': worker.ALLOWED_EXTRACTORS}) as downloader:
            self.assertIn('TikTokVM', downloader._ies)
            self.assertIn('Instagram', downloader._ies)
            self.assertIn('TikTok', downloader._ies)

    def test_canonicalizes_instagram_without_tracking(self):
        self.assertEqual(
            worker.validate_url('https://www.instagram.com/reel/Df5uoSBK01n/?cnvx=abc'),
            'https://www.instagram.com/reel/Df5uoSBK01n/',
        )

    def test_accepts_tiktok_video_and_share_links(self):
        for url in ['https://www.tiktok.com/@demo/video/123', 'https://vm.tiktok.com/Zabc/']:
            self.assertEqual(worker.validate_url(url), url)

    def test_rejects_unsafe_or_non_video_urls(self):
        for url in [
            'file://instagram.com/reel/abc/', 'http://instagram.com/reel/abc/',
            'https://instagram.com:444/reel/abc/', 'https://user@instagram.com/reel/abc/',
            'https://instagram.com.evil.test/reel/abc/', 'https://evil.instagram.com/reel/abc/',
            'https://127.0.0.1/reel/abc/', 'https://instagram.com/accounts/login/',
            'https://www.tiktok.com/@demo', 'https://www.instagram.com/reel/abc/%0a',
        ]:
            with self.subTest(url=url), self.assertRaises(ValueError):
                worker.validate_url(url)

    def test_rejects_private_addresses_even_after_a_redirect(self):
        for ip in ['127.0.0.1', '10.0.0.1', '169.254.169.254', '::1', '::ffff:127.0.0.1']:
            with self.subTest(ip=ip), self.assertRaises(ValueError):
                worker.require_public_address(ip)
        worker.require_public_address('8.8.8.8')

    def test_empty_speech_is_an_error(self):
        with self.assertRaisesRegex(ValueError, 'speech'):
            worker.build_result('https://www.instagram.com/reel/abc/', {}, [], 'en', 10)

    def test_preserves_speech_and_provenance(self):
        result = worker.build_result(
            'https://www.instagram.com/reel/abc/',
            {'uploader': 'Creator', 'description': 'Caption', 'title': 'Title'},
            [{'startSeconds': 0, 'endSeconds': 3, 'text': 'Try one small step.'}], 'en', 3,
        )
        self.assertEqual(result['text'], 'Try one small step.')
        self.assertEqual(result['source']['creator'], 'Creator')
        self.assertEqual(result['segments'][0]['endSeconds'], 3)

    def test_duration_limit_is_enforced(self):
        with self.assertRaisesRegex(ValueError, 'minutes'):
            worker.check_duration(181)
        worker.check_duration(180)

    def test_job_subprocess_timeout_cleans_up_files(self):
        import subprocess
        with patch('worker.subprocess.run', side_effect=subprocess.TimeoutExpired('worker', 240)):
            with tempfile.TemporaryDirectory() as directory:
                with patch('worker.tempfile.tempdir', directory):
                    with self.assertRaisesRegex(ValueError, 'timed out'):
                        worker.run_job('https://www.instagram.com/reel/abc/')
                self.assertEqual(list(Path(directory).iterdir()), [])

    def test_job_errors_do_not_expose_download_urls_or_logs(self):
        import subprocess
        failed = subprocess.CompletedProcess([], 1, '', 'secret download URL')
        with patch('worker.subprocess.run', return_value=failed):
            with self.assertRaisesRegex(ValueError, 'retrieve') as raised:
                worker.run_job('https://www.instagram.com/reel/abc/')
        self.assertNotIn('secret', str(raised.exception))

    def test_job_reads_result_only_after_success(self):
        import subprocess
        def run(command, **kwargs):
            Path(command[-1], 'result.json').write_text(json.dumps({'text': 'A real transcript'}))
            return subprocess.CompletedProcess(command, 0, '', '')
        with patch('worker.subprocess.run', side_effect=run):
            self.assertEqual(worker.run_job('https://www.instagram.com/reel/abc/')['text'], 'A real transcript')

    def test_rejects_multi_video_posts_before_download(self):
        class Downloader:
            def __init__(self, options):
                self.options = options
            def __enter__(self):
                return self
            def __exit__(self, *_args):
                pass
            def extract_info(self, url, download):
                assert download is False
                return {'_type': 'playlist', 'entries': []}
            def process_info(self, metadata):
                raise AssertionError('Must not download a playlist')
        with patch.dict('sys.modules', {'yt_dlp': SimpleNamespace(YoutubeDL=Downloader)}):
            with tempfile.TemporaryDirectory() as directory:
                with self.assertRaisesRegex(ValueError, 'one video'):
                    worker.download_media('https://www.instagram.com/p/abc/', directory)

    def test_single_video_download_does_not_use_stop_after_download_exception(self):
        class Downloader:
            def __init__(self, options):
                assert 'max_downloads' not in options
            def __enter__(self):
                return self
            def __exit__(self, *_args):
                pass
            def extract_info(self, url, download):
                assert download is False
                return {'id': 'abc'}
            def process_info(self, metadata):
                Path(directory, 'source.m4a').write_bytes(b'audio')
            def prepare_filename(self, metadata):
                return str(Path(directory, 'source.m4a'))
        with patch.dict('sys.modules', {'yt_dlp': SimpleNamespace(YoutubeDL=Downloader)}):
            with tempfile.TemporaryDirectory() as directory:
                media, _ = worker.download_media('https://www.instagram.com/reel/abc/', directory)
                self.assertEqual(media.read_bytes(), b'audio')


class WorkerHTTPTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = worker.ThreadingHTTPServer(('127.0.0.1', 0), worker.Handler)
        cls.server.worker_token = 'test-token'
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def request(self, payload, headers=None):
        request = urllib.request.Request(
            f'http://127.0.0.1:{self.server.server_port}/transcribe',
            data=json.dumps(payload).encode(),
            headers={'Content-Type': 'application/json', **(headers or {})},
        )
        try:
            response = urllib.request.urlopen(request, timeout=3)
        except urllib.error.HTTPError as response_error:
            response = response_error
        with response:
            return response.status, json.loads(response.read())

    def test_authentication_prevents_processing(self):
        with patch('worker.run_job') as job:
            status, _ = self.request({'url': 'https://www.instagram.com/reel/abc/'})
            self.assertEqual(status, 401)
            job.assert_not_called()

    def test_browser_origin_prevents_processing_even_with_token(self):
        status, _ = self.request({}, {'Authorization': 'Bearer test-token', 'Origin': 'https://example.com'})
        self.assertEqual(status, 403)

    def test_successful_server_request_returns_transcript(self):
        with patch('worker.run_job', return_value={'text': 'Actual speech'}) as job:
            status, result = self.request({'url': 'https://www.instagram.com/reel/abc/'}, {'Authorization': 'Bearer test-token'})
            self.assertEqual(status, 200)
            self.assertEqual(result['text'], 'Actual speech')
            job.assert_called_once_with('https://www.instagram.com/reel/abc/')

    def test_busy_worker_rejects_instead_of_queueing_without_limit(self):
        worker.BUSY.acquire()
        try:
            status, _ = self.request({}, {'Authorization': 'Bearer test-token'})
            self.assertEqual(status, 429)
        finally:
            worker.BUSY.release()

    def test_processing_failure_is_explicit(self):
        with patch('worker.run_job', side_effect=ValueError('No clear speech was found.')):
            status, result = self.request({'url': 'https://www.instagram.com/reel/abc/'}, {'Authorization': 'Bearer test-token'})
            self.assertEqual(status, 422)
            self.assertIn('speech', result['error'])


if __name__ == '__main__':
    unittest.main()
