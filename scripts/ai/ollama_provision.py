#!/usr/bin/env python3
"""Provision an explicit remote Ollama host; no local host or firewall changes."""
import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import socket
import subprocess
import sys
import tarfile
import tempfile
import time
import urllib.request
import uuid

ROOT = Path('/opt/atlas-ollama')
STATE = Path('/var/lib/atlas-ollama-provision')
UNIT = Path('/etc/systemd/system/ollama.service')
OVERRIDE = Path('/etc/systemd/system/ollama.service.d/zz-atlas-provision.conf')
ENV = {'OLLAMA_HOST':'127.0.0.1:11434','OLLAMA_FLASH_ATTENTION':'1','OLLAMA_KV_CACHE_TYPE':'q8_0','OLLAMA_NUM_PARALLEL':'1','OLLAMA_MAX_LOADED_MODELS':'1'}


class ProvisionError(Exception):
    pass


def run(argv, *, timeout=60, check=True, input=None):
    proc = subprocess.run(argv, input=input, text=True, capture_output=True, timeout=timeout)
    if check and proc.returncode:
        raise ProvisionError('command_failed:' + Path(argv[0]).name)
    return proc


def api(path, body=None, timeout=15):
    req = urllib.request.Request('http://127.0.0.1:11434'+path, data=json.dumps(body).encode() if body is not None else None, headers={'Content-Type':'application/json'})
    with urllib.request.urlopen(req, timeout=timeout) as response:
        return json.load(response)


def systemd(prop):
    return run(['systemctl','show','ollama.service','--property='+prop,'--value'],check=False).stdout.strip()


def probe():
    result = {'architecture':os.uname().machine,'cpu_count':os.cpu_count(),'service_active':systemd('ActiveState'),'service_enabled':systemd('UnitFileState')}
    memory = {}
    for line in Path('/proc/meminfo').read_text().splitlines():
        key, value = line.split(':', 1)
        if key in ('MemTotal', 'MemAvailable', 'SwapTotal', 'SwapFree'):
            memory[key + '_kib'] = int(value.split()[0])
    result['memory'] = memory
    try:
        result['api_version'] = api('/api/version').get('version')
        result['models'] = [{k:m.get(k) for k in ('name','size','digest')} for m in api('/api/tags').get('models',[])]
        result['loaded'] = [{k:m.get(k) for k in ('name','size','size_vram','context_length')} for m in api('/api/ps').get('models',[])]
    except Exception:
        result['api_available'] = False
    proc = run(['nvidia-smi','--query-gpu=name,driver_version,memory.total,memory.used,temperature.gpu','--format=csv,noheader,nounits'],check=False) if shutil.which('nvidia-smi') else None
    # Hardware-only output, never service environment or logs.
    result['gpu_columns'] = ['name','driver_version','memory_total_mib','memory_used_mib','temperature_c']
    result['gpu'] = [line.strip() for line in proc.stdout.splitlines()] if proc is not None and proc.returncode == 0 else []
    result['disk_free_bytes'] = shutil.disk_usage('/').free
    return result


def override_text(version, arch, context):
    env = ENV | {'OLLAMA_CONTEXT_LENGTH':str(context)}
    return '[Service]\nExecStart=\nExecStart='+str(ROOT / 'releases' / (version+'-'+arch) / 'bin/ollama')+' serve\n'+''.join('Environment="'+k+'='+v+'"\n' for k,v in env.items())


def atomic_write(path, text, mode=0o644):
    path.parent.mkdir(parents=True,exist_ok=True)
    temp = path.with_name(path.name+'.atlas-tmp')
    temp.write_text(text)
    temp.chmod(mode)
    os.replace(temp,path)


def snapshot():
    STATE.mkdir(parents=True,exist_ok=True,mode=0o700)
    identifier = time.strftime('%Y%m%dT%H%M%SZ',time.gmtime())+'-'+uuid.uuid4().hex[:8]
    directory = STATE / identifier
    directory.mkdir(mode=0o700)
    manifest = {'active':systemd('ActiveState')=='active','enabled':systemd('UnitFileState')=='enabled','files':[]}
    for name,path in [('unit',UNIT),('override',OVERRIDE)]:
        entry = {'name':name,'path':str(path),'exists':path.exists() or path.is_symlink(),'symlink':path.is_symlink()}
        if path.is_symlink():
            entry['target'] = os.readlink(path)
        elif path.exists():
            shutil.copy2(path,directory/name)
        manifest['files'].append(entry)
    atomic_write(directory/'manifest.json',json.dumps(manifest),0o600)
    return identifier


def rollback(identifier):
    if not re.fullmatch(r'\d{8}T\d{6}Z-[0-9a-f]{8}',identifier):
        raise ProvisionError('invalid_snapshot')
    directory = STATE / identifier
    manifest = json.loads((directory/'manifest.json').read_text())
    allowed = {str(UNIT),str(OVERRIDE)}
    for entry in manifest['files']:
        if entry['path'] not in allowed or entry['name'] not in ('unit','override'):
            raise ProvisionError('invalid_snapshot_manifest')
    run(['systemctl','stop','ollama.service'],check=False)
    for entry in manifest['files']:
        path = Path(entry['path'])
        if path.exists() or path.is_symlink():
            path.unlink()
        if entry['exists']:
            path.parent.mkdir(parents=True,exist_ok=True)
            if entry['symlink']:
                path.symlink_to(entry['target'])
            else:
                shutil.copy2(directory/entry['name'],path)
    run(['systemctl','daemon-reload'])
    run(['systemctl','enable' if manifest['enabled'] else 'disable','ollama.service'],check=False)
    if manifest['active']:
        run(['systemctl','start','ollama.service'])
    return {'rolled_back':identifier,'service_active':systemd('ActiveState')}


def ensure_user():
    if run(['id','ollama'],check=False).returncode:
        run(['useradd','--system','--user-group','--create-home','--home-dir','/usr/share/ollama','--shell','/usr/sbin/nologin','ollama'])
    for group in ('render','video'):
        if run(['getent','group',group],check=False).returncode == 0:
            run(['usermod','-a','-G',group,'ollama'])


def install_release(version, arch, expected_sha, timeout):
    release = ROOT/'releases'/(version+'-'+arch)
    marker = release/'.atlas-release.json'
    if marker.exists() and (release/'bin/ollama').exists():
        meta = json.loads(marker.read_text())
        if expected_sha and meta.get('sha256') != expected_sha:
            raise ProvisionError('existing_release_checksum_mismatch')
        return meta
    release.parent.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='.install-',dir=release.parent) as temp:
        temp = Path(temp)
        archive, unpacked = temp/'ollama.tar.zst', temp/'ollama.tar'
        url = 'https://github.com/ollama/ollama/releases/download/v'+version+'/ollama-linux-'+arch+'.tar.zst'
        run(['curl','--fail','--location','--silent','--show-error','--retry','2','--connect-timeout','20','--max-time',str(timeout),'--output',str(archive),url],timeout=timeout+10)
        with archive.open('rb') as source:
            digest = hashlib.file_digest(source,'sha256').hexdigest()
        if expected_sha and digest != expected_sha:
            raise ProvisionError('archive_checksum_mismatch')
        run(['zstd','--decompress','--quiet',str(archive),'-o',str(unpacked)],timeout=timeout)
        stage = temp/'release'
        stage.mkdir()
        with tarfile.open(unpacked) as tar:
            for member in tar.getmembers():
                parts = Path(member.name).parts
                if Path(member.name).is_absolute() or '..' in parts or (parts and parts[0] not in ('bin','lib','.')):
                    raise ProvisionError('unsafe_archive_path')
            tar.extractall(stage,filter='data')
        if not (stage/'bin/ollama').is_file():
            raise ProvisionError('archive_missing_binary')
        meta = {'version':version,'architecture':arch,'sha256':digest,'source':url}
        atomic_write(stage/'.atlas-release.json',json.dumps(meta))
        if release.exists():
            raise ProvisionError('incomplete_release_exists')
        os.replace(stage,release)
        return meta


def wait_healthy(version, context, timeout=45):
    deadline = time.monotonic()+timeout
    while time.monotonic() < deadline:
        try:
            data = api('/api/version',timeout=3)
            if data.get('version') != version:
                raise ProvisionError('api_version_mismatch')
            pid = int(systemd('MainPID'))
            values = dict(item.split(b'=',1) for item in Path('/proc/'+str(pid)+'/environ').read_bytes().split(b'\0') if b'=' in item)
            for key,value in (ENV | {'OLLAMA_CONTEXT_LENGTH':str(context)}).items():
                if values.get(key.encode()) != value.encode():
                    raise ProvisionError('effective_configuration_mismatch')
            return
        except Exception:
            time.sleep(1)
    raise ProvisionError('health_check_failed')


def install(args):
    arch = {'x86_64':'amd64','aarch64':'arm64'}.get(os.uname().machine)
    if not arch:
        raise ProvisionError('unsupported_architecture')
    for executable in ('curl','zstd','systemctl','nvidia-smi'):
        if not shutil.which(executable):
            raise ProvisionError('missing_dependency:'+executable)
    if systemd('EnvironmentFiles'):
        raise ProvisionError('existing_environment_file_requires_review')
    meta = install_release(args['version'],arch,args.get('sha256'),args['timeout'])
    desired = override_text(args['version'],arch,args['context'])
    if OVERRIDE.exists() and OVERRIDE.read_text() == desired and systemd('ActiveState')=='active' and systemd('UnitFileState')=='enabled':
        wait_healthy(args['version'],args['context'],timeout=5)
        return {'changed':False,'release':meta}
    identifier = snapshot()
    try:
        ensure_user()
        if not UNIT.exists() and systemd('LoadState')=='not-found':
            atomic_write(UNIT,'[Unit]\nDescription=Ollama local model service\nAfter=network-online.target\nWants=network-online.target\n\n[Service]\nExecStart=/bin/false\nUser=ollama\nGroup=ollama\nRestart=on-failure\nRestartSec=3\n\n[Install]\nWantedBy=multi-user.target\n')
        atomic_write(OVERRIDE,desired)
        run(['systemctl','daemon-reload'])
        run(['systemctl','enable','ollama.service'])
        run(['systemctl','restart','ollama.service'])
        wait_healthy(args['version'],args['context'])
    except Exception:
        try:
            rollback(identifier)
        except Exception:
            raise ProvisionError('install_failed_and_rollback_failed:'+identifier) from None
        raise ProvisionError('install_failed_rolled_back:'+identifier) from None
    return {'changed':True,'snapshot':identifier,'release':meta,'context':args['context'],'host':ENV['OLLAMA_HOST']}


def remote_main(args):
    action = args['action']
    if action in ('install','rollback') and os.geteuid()!=0:
        raise ProvisionError('root_required')
    if action in ('probe','inspect'):
        return probe()
    if action=='install':
        return install(args)
    if action=='rollback':
        return rollback(args['snapshot'])
    if action=='pull':
        result = api('/api/pull',{'model':args['model'],'stream':False},timeout=args['timeout'])
        if result.get('status')!='success':
            raise ProvisionError('pull_failed')
        return {'pulled':args['model'],'status':'success'}
    raise ProvisionError('invalid_action')


def parse_args(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action',choices=['probe','inspect','install','pull','rollback'])
    parser.add_argument('--ssh',required=True)
    parser.add_argument('--key',help='local private key path; never transferred or printed')
    parser.add_argument('--port',type=int,default=22)
    parser.add_argument('--version',help='explicit pinned release, without v')
    parser.add_argument('--context',type=int,default=65536)
    parser.add_argument('--model',help='required only for explicit pull')
    parser.add_argument('--sha256',help='optional independently verified release checksum')
    parser.add_argument('--snapshot',help='rollback identifier returned by install')
    parser.add_argument('--timeout',type=int,default=1800)
    parser.add_argument('--dry-run',action='store_true',help='no subprocess/network; emit redacted plan')
    args = parser.parse_args(argv)
    if not re.fullmatch(r'[A-Za-z0-9_.@-]+',args.ssh) or args.ssh.startswith('-'):
        parser.error('invalid SSH alias')
    if args.action=='install' and (not args.version or not re.fullmatch(r'\d+\.\d+\.\d+(?:[-.][A-Za-z0-9.]+)?',args.version)):
        parser.error('install requires a pinned --version')
    if args.action=='pull' and (not args.model or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_./:-]*',args.model)):
        parser.error('pull requires --model')
    if args.action=='rollback' and (not args.snapshot or not re.fullmatch(r'\d{8}T\d{6}Z-[0-9a-f]{8}',args.snapshot)):
        parser.error('rollback requires a valid --snapshot')
    if args.sha256 and not re.fullmatch(r'[a-fA-F0-9]{64}',args.sha256):
        parser.error('invalid checksum')
    if args.context<1024 or args.timeout<1 or not 1<=args.port<=65535:
        parser.error('invalid context, timeout or port')
    if args.sha256:
        args.sha256=args.sha256.lower()
    return args


def main(argv=None):
    args = parse_args(argv)
    payload = {k:getattr(args,k) for k in ('action','version','context','model','sha256','snapshot','timeout')}
    if args.dry_run:
        print(json.dumps({'dry_run':True,**payload,'remote_sudo':args.action in ('install','rollback'),'bind':'127.0.0.1:11434','env':ENV,'key_supplied':bool(args.key)},ensure_ascii=False))
        return 0
    command = ['ssh','-o','BatchMode=yes','-o','ConnectTimeout=10','-p',str(args.port)]
    if args.key:
        command += ['-i',str(Path(args.key).expanduser())]
    command += ['--',args.ssh]
    encoded = base64.urlsafe_b64encode(json.dumps(payload).encode()).decode()
    remote = (['sudo','-n'] if args.action in ('install','rollback') else [])+['python3','-','--remote-request',encoded]
    command += remote
    proc = run(command,input=Path(__file__).read_text(),timeout=args.timeout+180,check=False)
    # Ignore SSH banners and untrusted stderr. Remote output is a single JSON object.
    try:
        result = json.loads(proc.stdout)
    except (ValueError,TypeError):
        result = {'error':'remote_execution_failed','exit_code':proc.returncode}
    print(json.dumps(result,ensure_ascii=False))
    return 0 if proc.returncode==0 and 'error' not in result else 1


if __name__=='__main__':
    try:
        if len(sys.argv)==3 and sys.argv[1]=='--remote-request':
            request = json.loads(base64.urlsafe_b64decode(sys.argv[2]))
            print(json.dumps(remote_main(request),ensure_ascii=False))
        else:
            raise SystemExit(main())
    except Exception as exc:
        message = str(exc) if isinstance(exc,ProvisionError) else type(exc).__name__
        print(json.dumps({'error':message}))
        raise SystemExit(1)
