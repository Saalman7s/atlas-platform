import contextlib
import io
import json
from pathlib import Path
import tempfile
import tomllib
import unittest
from unittest.mock import patch

import ollama_register as r


class RegisterTests(unittest.TestCase):
    def fixture(self,root):
        stations=root/'ops/tools/ollama-stations'
        sessions=root/'ops/tools/gapcode-sessions'
        stations.mkdir(parents=True)
        sessions.mkdir(parents=True)
        (stations/'stations.json').write_text(json.dumps({'stations':[{'id':'office','upstream':'http://127.0.0.1:11411'}]}))
        (stations/'tunnels.conf').write_text('office 11411 old localhost:11434\n')
        (stations/'ask.py').write_text('AGENTS = {"office": {"models": ["old"]}}\nAUTO_ORDER = ["office"]\n')
        (sessions/'gc_sessions.py').write_text('OLLAMA_STATIONS = ("office",)\n')
        config=root/'config.toml'
        config.write_text('[model_providers.ollama-office]\nname = "office"\nbase_url = "http://127.0.0.1:11400/office/v1"\nexperimental_bearer_token = "fixture-secret-do-not-print"\n')
        ssh=root/'ssh'
        ssh.write_text('Host other\n  HostName other.example\n')
        return ['--ops-root',str(root/'ops'),'--station','gpu1','--alias','gpu-fixture','--host','192.0.2.1','--user','ubuntu','--key',str(root/'private-key'),'--model','fixture:tiny','--context','65536','--local-port','11416','--gapcode-config',str(config),'--ssh-config',str(ssh),'--backup-root',str(root/'backups')]
    def test_dry_run_then_apply_and_idempotence(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)
            argv=self.fixture(root)
            original=(root/'config.toml').read_text()
            output=io.StringIO()
            with contextlib.redirect_stdout(output):
                r.main(argv)
            self.assertEqual((root/'config.toml').read_text(),original)
            self.assertNotIn('fixture-secret',output.getvalue())
            with contextlib.redirect_stdout(io.StringIO()):
                r.main(argv+['--apply'])
            data=tomllib.loads((root/'config.toml').read_text())
            self.assertEqual(data['model_providers']['ollama-gpu1']['experimental_bearer_token'],'fixture-secret-do-not-print')
            self.assertIn('Host other',(root/'ssh').read_text())
            output=io.StringIO()
            with contextlib.redirect_stdout(output):
                r.main(argv)
            self.assertEqual(json.loads(output.getvalue())['changed_files'],0)
    def test_concurrent_change_refused(self):
        with tempfile.TemporaryDirectory() as temp:
            path=Path(temp)/'file'
            path.write_text('other writer')
            with self.assertRaisesRegex(r.RegistrationError,'concurrent_file_change'):
                r.apply_changes([(path,'original','new')],Path(temp)/'backups')
            self.assertEqual(path.read_text(),'other writer')
    def test_python_unicode_offsets_preserve_other_values(self):
        text='AGENTS = {"دفتر": {"name": "متن"}, "gpu1": {"models": ["old"]}}\nAUTO_ORDER = ["gpu1"]\n'
        result=r.update_ask(text,'gpu1','fixture:tiny',98304)
        self.assertIn('"دفتر": {"name": "متن"}',result)
        self.assertIn('98304',result)
    def test_nested_provider_auth_is_not_silently_lost(self):
        text='[model_providers.ollama-office]\nname="office"\nbase_url="http://localhost"\n[model_providers.ollama-office.http_headers]\nAuthorization="fixture"\n'
        with self.assertRaises(r.RegistrationError):
            r.update_provider(text,'gpu1','ollama-office','http://127.0.0.1:11400')


if __name__=='__main__':
    unittest.main()
