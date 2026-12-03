import contextlib
import io
import json
from pathlib import Path
import tempfile
import tomllib
import unittest

import gapcode_station as s


class StationSeedTests(unittest.TestCase):
    def fixture(self,root):
        source=root/'source'
        (source/'skills/.system').mkdir(parents=True)
        (source/'AGENTS.md').write_text('fixture system rules')
        (source/'auth.json').write_text('cloud-secret-must-not-copy')
        (source/'config.toml').write_text('model="cloud-model"\n[model_providers.cloud]\nexperimental_bearer_token="cloud-secret"\n[model_providers.ollama-gpu1]\nname="GPU"\nbase_url="http://127.0.0.1:11400/gpu1/v1"\nexperimental_bearer_token="gateway-fixture-secret"\n')
        registry=root/'stations.json'
        registry.write_text(json.dumps({'stations':[{'id':'gpu1','context':65536}]}))
        return ['--source-home',str(source),'--home',str(root/'gpu'),'--station','gpu1','--model','fixture:tiny','--registry',str(registry)]
    def test_seed_isolated_provider_without_cloud_state_and_idempotent(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            argv=self.fixture(root)
            output=io.StringIO()
            with contextlib.redirect_stdout(output):
                s.main(argv)
            self.assertFalse((root/'gpu').exists())
            self.assertNotIn('secret',output.getvalue())
            with contextlib.redirect_stdout(io.StringIO()):
                s.main(argv+['--apply'])
            config=tomllib.loads((root/'gpu/config.toml').read_text())
            self.assertEqual(set(config['model_providers']),{'ollama-gpu1'})
            self.assertEqual(config['model_context_window'],65536)
            self.assertEqual(config['model_auto_compact_token_limit'],55705)
            self.assertFalse((root/'gpu/auth.json').exists())
            self.assertTrue((root/'gpu/AGENTS.md').is_symlink())
            self.assertTrue((root/'gpu/skills/.system').is_symlink())
            self.assertEqual((root/'gpu/config.toml').stat().st_mode & 0o777,0o600)
            output=io.StringIO()
            with contextlib.redirect_stdout(output):
                s.main(argv)
            self.assertFalse(json.loads(output.getvalue())['config_changed'])
            self.assertEqual(json.loads(output.getvalue())['system_links_to_create'],0)
    def test_refuses_existing_unowned_home(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            argv=self.fixture(root)
            (root/'gpu').mkdir()
            (root/'gpu/config.toml').write_text('model="existing"')
            with self.assertRaisesRegex(s.SeedError,'not_owned'):
                s.main(argv)
    def test_invalid_registry_context_is_rejected(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            argv=self.fixture(root)
            (root/'stations.json').write_text(json.dumps({'stations':[{'id':'gpu1','context':None}]}))
            with self.assertRaisesRegex(s.SeedError,'registered_context'):
                s.main(argv)


if __name__=='__main__':
    unittest.main()
