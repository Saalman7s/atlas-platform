"""No network, SSH, systemd or real account changes; isolated filesystem fixtures."""
import contextlib
import io
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import ollama_provision as p


class ProvisionTests(unittest.TestCase):
    def test_dry_run_never_calls_ssh_or_leaks_key_path(self):
        output = io.StringIO()
        with patch.object(p,'run',side_effect=AssertionError('no processes')), contextlib.redirect_stdout(output):
            self.assertEqual(p.main(['install','--ssh','fixture','--key','/secret/path','--version','0.40.19','--context','98304','--dry-run']),0)
        value = json.loads(output.getvalue())
        self.assertEqual(value['env']['OLLAMA_HOST'],'127.0.0.1:11434')
        self.assertTrue(value['key_supplied'])
        self.assertNotIn('/secret/path',output.getvalue())
    def test_probe_reports_cpu_memory_and_driver_columns(self):
        with patch.object(p,'systemd',return_value='active'),patch.object(p,'api',side_effect=OSError()),patch.object(p.os,'cpu_count',return_value=8),patch.object(p.Path,'read_text',return_value='MemTotal: 16000000 kB\nMemAvailable: 14000000 kB\nSwapTotal: 0 kB\nSwapFree: 0 kB\n'),patch.object(p.shutil,'which',return_value='/fixture'),patch.object(p,'run',return_value=subprocess.CompletedProcess([],0,'RTX Fixture, 595.80, 24576, 2000, 40\n','')):
            result=p.probe()
        self.assertEqual(result['cpu_count'],8)
        self.assertEqual(result['memory']['MemTotal_kib'],16000000)
        self.assertIn('driver_version',result['gpu_columns'])
        self.assertIn('595.80',result['gpu'][0])
    def test_explicit_version_and_model_required(self):
        with contextlib.redirect_stderr(io.StringIO()):
            for argv in [['install','--ssh','fixture'],['pull','--ssh','fixture'],['probe','--ssh','bad;command']]:
                with self.assertRaises(SystemExit):
                    p.parse_args(argv)
    def test_override_is_deterministic_and_loopback(self):
        text = p.override_text('0.40.19','amd64',98304)
        self.assertEqual(text,p.override_text('0.40.19','amd64',98304))
        self.assertIn('OLLAMA_KV_CACHE_TYPE=q8_0',text)
        self.assertIn('OLLAMA_CONTEXT_LENGTH=98304',text)
        self.assertIn('ExecStart=\nExecStart=/opt/atlas-ollama/releases/',text)
        self.assertNotIn('0.0.0.0',text)
    def test_snapshot_and_rollback_restore_only_owned_files(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            unit, override, state = root/'unit',root/'dropins/override',root/'state'
            unit.write_text('original unit')
            override.parent.mkdir()
            override.write_text('original settings')
            other = override.parent/'unrelated.conf'
            other.write_text('keep')
            def systemd(prop):
                return {'ActiveState':'active','UnitFileState':'enabled'}.get(prop,'')
            with patch.object(p,'UNIT',unit),patch.object(p,'OVERRIDE',override),patch.object(p,'STATE',state),patch.object(p,'systemd',side_effect=systemd),patch.object(p,'run',return_value=subprocess.CompletedProcess([],0,'','')):
                identifier = p.snapshot()
                unit.write_text('changed unit')
                override.write_text('changed settings')
                p.rollback(identifier)
            self.assertEqual(unit.read_text(),'original unit')
            self.assertEqual(override.read_text(),'original settings')
            self.assertEqual(other.read_text(),'keep')
    def test_idempotent_install_does_not_restart_or_snapshot(self):
        with tempfile.TemporaryDirectory() as directory:
            override = Path(directory)/'override'
            override.write_text(p.override_text('0.40.19','amd64',98304))
            def systemd(prop):
                return {'ActiveState':'active','UnitFileState':'enabled','EnvironmentFiles':''}.get(prop,'')
            with patch.object(p,'OVERRIDE',override),patch.object(p,'systemd',side_effect=systemd),patch.object(p.shutil,'which',return_value='/fixture'),patch.object(p,'install_release',return_value={'sha256':'fixture'}),patch.object(p,'wait_healthy'),patch.object(p,'snapshot',side_effect=AssertionError('no snapshot')),patch.object(p.os,'uname',return_value=type('U',(),{'machine':'x86_64'})()):
                self.assertFalse(p.install({'version':'0.40.19','context':98304,'timeout':1})['changed'])
    def test_install_failure_rolls_back(self):
        with tempfile.TemporaryDirectory() as directory:
            override, unit = Path(directory)/'override',Path(directory)/'unit'
            unit.write_text('existing')
            with patch.object(p,'OVERRIDE',override),patch.object(p,'UNIT',unit),patch.object(p,'systemd',return_value=''),patch.object(p.shutil,'which',return_value='/fixture'),patch.object(p,'install_release',return_value={}),patch.object(p,'ensure_user'),patch.object(p,'snapshot',return_value='fixture'),patch.object(p,'run',return_value=subprocess.CompletedProcess([],0,'','')),patch.object(p,'wait_healthy',side_effect=p.ProvisionError('failed')),patch.object(p,'rollback') as rollback,patch.object(p.os,'uname',return_value=type('U',(),{'machine':'x86_64'})()):
                with self.assertRaisesRegex(p.ProvisionError,'rolled_back:fixture'):
                    p.install({'version':'0.40.19','context':98304,'timeout':1})
                rollback.assert_called_once_with('fixture')
    def test_pull_uses_only_explicit_model(self):
        with patch.object(p,'api',return_value={'status':'success'}) as api:
            self.assertEqual(p.remote_main({'action':'pull','model':'fixture:tiny','timeout':3})['pulled'],'fixture:tiny')
            api.assert_called_once_with('/api/pull',{'model':'fixture:tiny','stream':False},timeout=3)
    def test_checksum_mismatch_rejected_before_release_reuse(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            release = root/'releases/0.40.19-amd64'
            (release/'bin').mkdir(parents=True)
            (release/'bin/ollama').write_text('fixture')
            (release/'.atlas-release.json').write_text(json.dumps({'sha256':'a'*64}))
            with patch.object(p,'ROOT',root):
                with self.assertRaisesRegex(p.ProvisionError,'checksum_mismatch'):
                    p.install_release('0.40.19','amd64','b'*64,1)


if __name__=='__main__':
    unittest.main()
