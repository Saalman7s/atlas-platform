#!/usr/bin/env python3
"""Seed an independent local-model GAPCODE_HOME; no cloud state/auth copy or daemon action."""
import argparse
import json
import os
from pathlib import Path
import re
import tempfile
import tomllib
import urllib.parse


class SeedError(Exception):
    pass


def toml_value(value):
    if isinstance(value, str):
        return json.dumps(value, ensure_ascii=False)
    if isinstance(value, bool):
        return str(value).lower()
    if isinstance(value, int):
        return str(value)
    if isinstance(value, list):
        return '[' + ', '.join(toml_value(v) for v in value) + ']'
    if isinstance(value, dict):
        return '{ ' + ', '.join(json.dumps(k) + ' = ' + toml_value(v) for k,v in value.items()) + ' }'
    raise SeedError('unsupported_provider_value')


def build(args):
    source_home=Path(args.source_home).expanduser().resolve()
    destination=Path(args.home).expanduser().resolve()
    if source_home==destination:
        raise SeedError('independent_home_required')
    registry=Path(args.registry).expanduser()
    stations=json.loads(registry.read_text()).get('stations',[])
    matches=[s for s in stations if s.get('id')==args.station]
    context=matches[0].get('context') if len(matches)==1 else None
    if type(context) is not int or context<1024:
        raise SeedError('registered_context_required')
    provider_name='ollama-'+args.station
    source_name=args.source_provider or provider_name
    source=tomllib.loads((source_home/'config.toml').read_text()).get('model_providers',{}).get(source_name)
    if not isinstance(source,dict):
        raise SeedError('source_gateway_provider_missing')
    parsed=urllib.parse.urlsplit(source.get('base_url',''))
    if parsed.scheme not in ('http','https') or parsed.hostname not in ('127.0.0.1','localhost','::1') or parsed.username or parsed.password or parsed.query or parsed.fragment:
        raise SeedError('source_must_be_loopback_gateway')
    if not parsed.path.endswith('/'+args.station+'/v1'):
        raise SeedError('source_gateway_station_mismatch')
    if source.get('requires_openai_auth'):
        raise SeedError('cloud_auth_provider_not_allowed')
    allowed={'name','base_url','wire_api','experimental_bearer_token','env_key','http_headers','env_http_headers','request_max_retries','stream_max_retries','stream_idle_timeout_ms'}
    provider={key:value for key,value in source.items() if key in allowed}
    if not any(provider.get(key) for key in ('experimental_bearer_token','env_key','http_headers','env_http_headers')):
        raise SeedError('gateway_credential_missing')
    provider['name']='Ollama '+args.station
    provider['wire_api']='responses'
    provider['requires_openai_auth']=False
    top={'model':args.model,'model_provider':provider_name,'model_context_window':context,
         'model_auto_compact_token_limit':context*85//100,'approval_policy':'never','sandbox_mode':'danger-full-access'}
    config=''.join(key+' = '+toml_value(value)+'\n' for key,value in top.items())
    config+='\n[model_providers.'+provider_name+']\n'
    config+=''.join(key+' = '+toml_value(value)+'\n' for key,value in provider.items())
    parsed_config=tomllib.loads(config)
    if set(parsed_config['model_providers'])!={provider_name}:
        raise SeedError('unexpected_provider')
    marker=destination/'.station-seed.json'
    config_path=destination/'config.toml'
    if config_path.exists():
        if not marker.exists() or json.loads(marker.read_text()).get('station')!=args.station:
            raise SeedError('existing_home_not_owned_by_seed')
        current=tomllib.loads(config_path.read_text())
        if set(current.get('model_providers',{}))!={provider_name}:
            raise SeedError('existing_home_has_other_providers')
    links=[]
    for relative in ('AGENTS.md','skills/.system'):
        source_path=source_home/relative
        if not source_path.exists():
            raise SeedError('required_system_resource_missing:'+relative)
        target=destination/relative
        if target.is_symlink():
            if target.resolve()!=source_path.resolve():
                raise SeedError('existing_resource_link_conflict:'+relative)
        elif target.exists():
            raise SeedError('existing_resource_conflict:'+relative)
        else:
            links.append((target,source_path))
    changed=not config_path.exists() or config_path.read_text()!=config
    return destination,config,links,changed,context


def private_write(path,content):
    with tempfile.NamedTemporaryFile('w',dir=path.parent,delete=False) as file:
        file.write(content)
        temporary=Path(file.name)
    temporary.chmod(0o600)
    os.replace(temporary,path)


def main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-home',default='~/.gapcode')
    parser.add_argument('--home',required=True)
    parser.add_argument('--station',required=True)
    parser.add_argument('--model',required=True)
    parser.add_argument('--registry',default=os.environ.get('OLLAMA_GW_STATIONS',str(Path(__file__).resolve().parents[3]/'aatilis_ops/tools/ollama-stations/stations.json')))
    parser.add_argument('--source-provider')
    parser.add_argument('--apply',action='store_true',help='otherwise dry-run; never starts/restarts daemon')
    args=parser.parse_args(argv)
    if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.-]*',args.station):
        parser.error('invalid station')
    destination,config,links,changed,context=build(args)
    if args.apply:
        destination.mkdir(parents=True,exist_ok=True,mode=0o700)
        destination.chmod(0o700)
        for target,source in links:
            target.parent.mkdir(parents=True,exist_ok=True)
            target.symlink_to(source)
        config_path=destination/'config.toml'
        if changed:
            if config_path.exists():
                private_write(destination/'.config.seed-backup.toml',config_path.read_text())
            private_write(config_path,config)
        private_write(destination/'.station-seed.json',json.dumps({'station':args.station,'provider':'ollama-'+args.station,'context_source':'registry'}))
    print(json.dumps({'dry_run':not args.apply,'station':args.station,'context':context,'auto_compact':context*85//100,
                      'config_changed':changed,'system_links_to_create':len(links),'providers':1,'cloud_state_copied':False,'daemon_started':False}))
    return 0


if __name__=='__main__':
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(json.dumps({'error':str(exc) if isinstance(exc,SeedError) else type(exc).__name__}))
        raise SystemExit(1)
