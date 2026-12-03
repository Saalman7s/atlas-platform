import contextlib
import importlib.util
import io
import json
import os
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

MODULE = Path(__file__).resolve().parents[3] / 'aatilis_ops/tools/gapcode-sessions/gc_sessions.py'
spec = importlib.util.spec_from_file_location('gpu_gc_sessions_fixture', MODULE)
gc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gc)


class FixtureClient:
    def __init__(self, provider):
        self.provider, self.calls = provider, []
    def call(self, method, params):
        self.calls.append((method, params))
        if method in ('thread/start', 'thread/read'):
            return {'thread':{'id':'fixture-thread','modelProvider':self.provider,'status':{'type':'idle'}}}
        return {}


class ContextTests(unittest.TestCase):
    def test_spawn_and_resume_use_same_registry(self):
        with tempfile.TemporaryDirectory() as temp:
            registry = Path(temp)/'stations.json'
            registry.write_text(json.dumps({'stations':[{'id':'gpu1','context':98304}]}))
            client = FixtureClient('ollama-gpu1')
            with patch.dict(os.environ,{'OLLAMA_GW_STATIONS':str(registry)}), patch.object(gc,'client',return_value=client),contextlib.redirect_stdout(io.StringIO()),contextlib.redirect_stderr(io.StringIO()):
                gc.cmd_spawn(SimpleNamespace(cwd=temp,prompt='fixture',prompt_file=None,model='ollama:gpu1:fixture',name='fixture',effort=None))
            start = next(p for method,p in client.calls if method=='thread/start')
            resume = next(p for method,p in client.calls if method=='thread/resume')
            expected = {'model_context_window':98304,'model_auto_compact_token_limit':83558}
            self.assertEqual(start['config'],expected)
            self.assertEqual(resume['config'],expected)
    def test_send_resume_cloud_unchanged_and_legacy_noop(self):
        with tempfile.TemporaryDirectory() as temp:
            registry=Path(temp)/'stations.json'
            registry.write_text(json.dumps({'stations':[{'id':'office'}]}))
            for provider in ('cloud','ollama-office'):
                client=FixtureClient(provider)
                with patch.dict(os.environ,{'OLLAMA_GW_STATIONS':str(registry)}):
                    gc.start_turn(client,'fixture-thread','fixture')
                resume=next(p for method,p in client.calls if method=='thread/resume')
                self.assertNotIn('config',resume)
    def test_registered_invalid_context_fails_before_resume(self):
        with tempfile.TemporaryDirectory() as temp:
            registry=Path(temp)/'stations.json'
            registry.write_text(json.dumps({'stations':[{'id':'gpu1','context':'65536'}]}))
            client=FixtureClient('ollama-gpu1')
            with patch.dict(os.environ,{'OLLAMA_GW_STATIONS':str(registry)}),self.assertRaises(ValueError):
                gc.start_turn(client,'fixture-thread','fixture')
            self.assertFalse(any(method=='thread/resume' for method,_ in client.calls))


if __name__=='__main__':
    unittest.main()
