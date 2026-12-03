"""Offline integration tests; synthetic server, no GPU or ERP access."""
import contextlib
import io
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import tempfile
from pathlib import Path
import threading
import time
import unittest
from unittest.mock import patch

import model_eval as m


class FixtureServer(BaseHTTPRequestHandler):
    requests = []
    def log_message(self, *_):
        pass
    def do_GET(self):
        self.send_response(200)
        self.end_headers()
        self.wfile.write(json.dumps({'models':[{'name':'fixture:tiny','context_length':4096,'size':100,'size_vram':100,'digest':'fixture'}]}).encode())
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
        self.requests.append(body)
        prompt = body['messages'][-1]['content']
        if 'tools' in body:
            message = {'content':'','tool_calls':[{'function':{'name':'fixture_tasks','arguments':{'project':'PROJ-0042'}}}]}
        elif any(x['role'] == 'tool' for x in body['messages']):
            message = {'content':json.dumps({'count':2,'ids':['TASK-17','TASK-18']})}
        elif 'paid' in prompt:
            message = {'content':json.dumps({'paid':False,'confirmed':False})}
        elif 'page(items' in prompt:
            message = {'content':'def page(items,n,size):\n if n <= 0 or size <= 0: raise ValueError()\n return items[(n-1)*size:n*size]'}
        elif 'PROJ-0061' in prompt:
            message = {'content':json.dumps({'owner':'TEAM-61','remaining':9,'blocked':True})}
        else:
            message = {'content':json.dumps({'remaining':7,'blocked':False})}
        self.send_response(200)
        self.end_headers()
        self.wfile.write((json.dumps({'message':message,'done':False})+'\n').encode())
        self.wfile.flush()
        self.wfile.write((json.dumps({'message':{'content':''},'done':True,'prompt_eval_count':100,'prompt_eval_duration':100000000,'eval_count':20,'eval_duration':200000000,'done_reason':'stop'})+'\n').encode())


class EvaluationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(('127.0.0.1',0), FixtureServer)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()
    def args(self, output, mode='smoke', extra=None):
        return m.parse_args([mode,'--endpoint',f'http://127.0.0.1:{self.server.server_port}','--model','fixture:tiny','--context','4096','--output',output,'--time-budget','10']+(extra or []))
    def test_full_smoke_tool_roundtrip_and_private_output(self):
        with tempfile.TemporaryDirectory() as tmp, contextlib.redirect_stdout(io.StringIO()):
            runner = m.Runner(self.args(tmp+'/out.jsonl'))
            self.assertEqual(runner.execute(),0)
            self.assertEqual(len(runner.records),5)
            self.assertTrue(all(r['passed'] for r in runner.records))
            self.assertEqual(runner.records[0]['prompt_tok_s'],1000)
            self.assertEqual(runner.records[0]['decode_tok_s'],100)
            self.assertIsNotNone(runner.records[0]['ttft_s'])
            data = Path(tmp+'/out.jsonl').read_text()
            self.assertNotIn('content',data)
            self.assertNotIn('endpoint',data)
            self.assertNotIn('messages',data)
    def test_context_calibration_reports_input_not_allocation(self):
        with tempfile.TemporaryDirectory() as tmp, contextlib.redirect_stdout(io.StringIO()):
            runner = m.Runner(self.args(tmp+'/out.jsonl','context',['--target-input-tokens','3000']))
            self.assertEqual(runner.execute(),0)
            result = runner.records[-1]
            self.assertEqual(result['context'],4096)
            self.assertEqual(result['prompt_eval_count'],100)
            self.assertEqual(result['actual_input_plus_reserve'],612)
            self.assertEqual(result['synthetic_rows'],2910)
    def test_context_growth_fails_closed_without_measured_memory(self):
        with tempfile.TemporaryDirectory() as tmp, contextlib.redirect_stdout(io.StringIO()):
            runner = m.Runner(self.args(tmp+'/out.jsonl','context',['--context','8192']))
            self.assertEqual(runner.execute(),1)
            self.assertEqual(runner.records[-1]['case'],'preflight')
    def test_no_credentials_or_server_error_in_errors(self):
        self.assertEqual(m.safe_error(RuntimeError('secret-token')), 'RuntimeError')
        with self.assertRaises(ValueError):
            m.Client('http://user:secret@localhost:11434',time.monotonic()+3)
    def test_code_never_executes_and_rejects_import(self):
        self.assertFalse(m.code_check('import os\nos.remove("/tmp/fixture")'))
        self.assertFalse(m.code_check('def page(items,n,size):\n return []'))
    def test_headroom_and_temperature_guards(self):
        guard = m.Telemetry(None,True,1024,85,time.monotonic()+10)
        guard.samples = [{'free_mib':500,'temp_c':40}]
        with self.assertRaisesRegex(m.GuardError,'vram_headroom'):
            guard.check()
        guard.samples = [{'free_mib':2000,'temp_c':90}]
        with self.assertRaisesRegex(m.GuardError,'temperature_limit'):
            guard.check()
    def test_unknown_loaded_model_fails_closed(self):
        with tempfile.TemporaryDirectory() as tmp, contextlib.redirect_stdout(io.StringIO()), patch.object(m,'loaded_model',return_value={'available':False}):
            runner = m.Runner(self.args(tmp+'/out.jsonl'))
            self.assertEqual(runner.execute(),1)
            self.assertEqual(len(runner.records),1)
            self.assertEqual(runner.records[0]['error'],'loaded_model_unknown')
    def test_context_guard_is_recorded_without_traceback(self):
        with tempfile.TemporaryDirectory() as tmp, contextlib.redirect_stdout(io.StringIO()):
            runner = m.Runner(self.args(tmp+'/out.jsonl','context'))
            with patch.object(runner,'context',side_effect=m.GuardError('previous_safety_failure')):
                self.assertEqual(runner.execute(),1)
            self.assertEqual(runner.records[-1]['case'],'context_guard')
    def test_host_memory_summary_is_whole_host(self):
        guard = m.Telemetry(None,True,1024,85,time.monotonic()+10)
        guard.samples = [{'used_mib':1000,'free_mib':2000,'temp_c':40,'power_w':50}]
        with patch.object(m.Path,'read_text',return_value='MemTotal: 8192000 kB\nMemAvailable: 4096000 kB\nSwapTotal: 1024000 kB\nSwapFree: 512000 kB\n'):
            guard.sample_host_memory()
        memory = guard.summary()['host_memory']
        self.assertEqual(memory['total_mib'],8000)
        self.assertEqual(memory['min_available_mib'],4000)
        self.assertEqual(memory['peak_used_mib'],4000)
        self.assertEqual(memory['peak_swap_used_mib'],500)
        self.assertEqual(memory['scope'],'whole_host_not_model_process')
    def test_time_budget_before_request(self):
        client = m.Client('http://localhost',time.monotonic()-1)
        with self.assertRaises(TimeoutError):
            client.remaining()
    def test_offload_fails_run(self):
        with tempfile.TemporaryDirectory() as tmp, contextlib.redirect_stdout(io.StringIO()), patch.object(m,'loaded_model',return_value={'available':True,'offload_bytes':20}):
            runner = m.Runner(self.args(tmp+'/out.jsonl'))
            self.assertEqual(runner.execute(),1)
            self.assertEqual(len(runner.records),1)
            self.assertEqual(runner.records[0]['error'],'cpu_offload')


if __name__ == '__main__':
    unittest.main()
