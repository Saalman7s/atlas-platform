#!/usr/bin/env python3
"""Register a fixed local station in existing CLI/gateway config; dry-run by default."""
import argparse
import ast
import json
import os
from pathlib import Path
import re
import shutil
import tempfile
import time
import tomllib
import uuid


class RegistrationError(Exception):
    pass


def source_replace(text, node, replacement):
    lines = text.encode().splitlines(keepends=True)
    start = sum(map(len,lines[:node.lineno-1]))+node.col_offset
    end = sum(map(len,lines[:node.end_lineno-1]))+node.end_col_offset
    return (b''.join(lines)[:start]+replacement.encode()+b''.join(lines)[end:]).decode()


def assignment(text,name):
    for node in ast.parse(text).body:
        if isinstance(node,ast.Assign) and any(isinstance(t,ast.Name) and t.id==name for t in node.targets):
            return node.value
    raise RegistrationError('missing_assignment:'+name)


def update_ask(text, station, model, context):
    node = assignment(text,'AGENTS')
    value = ast.literal_eval(node)
    entry = value.get(station,{'name':'مدیر','embed':None}) | {'models':[model],'context':context,'about':'ایستگاه ثابت سازمان هوشمند؛ کانتکست تنظیم‌شده '+str(context)}
    if station in value:
        selected = next(v for k,v in zip(node.keys,node.values) if ast.literal_eval(k)==station)
        text = source_replace(text,selected,repr(entry))
    else:
        value[station]=entry
        text=source_replace(text,node,repr(value))
    node = assignment(text,'AUTO_ORDER')
    order = ast.literal_eval(node)
    if station not in order:
        text = source_replace(text,node,repr(order+[station]))
    ast.parse(text)
    return text


def update_gc(text,station):
    node=assignment(text,'OLLAMA_STATIONS')
    values=ast.literal_eval(node)
    if station not in values:
        text=source_replace(text,node,repr(tuple(values)+(station,)))
    ast.parse(text)
    return text


def provider_section(text,name):
    pattern=r'(?ms)^\[model_providers\.'+re.escape(name)+r'\][ \t]*\n.*?(?=^\[|\Z)'
    return re.search(pattern,text)


def update_provider(text,station,source,gateway):
    data=tomllib.loads(text)
    providers=data.get('model_providers',{})
    target='ollama-'+station
    original=target if target in providers else source
    if original not in providers:
        raise RegistrationError('source_provider_missing')
    if not any(k in providers[original] for k in ('experimental_bearer_token','env_key','http_headers','env_http_headers')):
        raise RegistrationError('source_provider_has_no_auth')
    match=provider_section(text,original)
    if not match:
        raise RegistrationError('unsupported_provider_section')
    body=match.group()
    body=re.sub(r'^\[model_providers\.[^\]]+\]', '[model_providers.'+target+']',body,count=1)
    for key,value in [('name','Ollama '+station),('base_url',gateway.rstrip('/')+'/'+station+'/v1')]:
        line=key+' = '+json.dumps(value,ensure_ascii=False)
        if re.search(r'^'+key+r'\s*=',body,re.M):
            body=re.sub(r'^'+key+r'\s*=.*$',line,body,flags=re.M)
        else:
            body+='\n'+line+'\n'
    existing=provider_section(text,target)
    if existing:
        result=text[:existing.start()]+body+text[existing.end():]
    else:
        result=text.rstrip()+'\n\n'+body.rstrip()+'\n'
    parsed=tomllib.loads(result)
    for key,value in providers[original].items():
        if key not in ('name','base_url') and parsed['model_providers'][target].get(key)!=value:
            raise RegistrationError('unsupported_nested_provider_configuration')
    if parsed['model_providers'][target].get('base_url')!=gateway.rstrip('/')+'/'+station+'/v1':
        raise RegistrationError('provider_validation_failed')
    return result


def update_ssh(text,alias,host,user,port,key):
    pattern=r'(?ims)^Host[ \t]+'+re.escape(alias)+r'[ \t]*\n.*?(?=^(?:Host|Match)[ \t]|\Z)'
    found=list(re.finditer(pattern,text))
    if len(found)>1:
        raise RegistrationError('duplicate_ssh_alias')
    if not found and re.search(r'^Host\s+.*\b'+re.escape(alias)+r'\b',text,re.M|re.I):
        raise RegistrationError('ssh_alias_in_multi_host_block')
    directives={'HostName':host,'User':user,'Port':str(port),'IdentityFile':str(key),'IdentitiesOnly':'yes','ServerAliveInterval':'30','ServerAliveCountMax':'3'}
    body=found[0].group() if found else 'Host '+alias+'\n'
    for name,value in directives.items():
        body=re.sub(r'^[ \t]*'+name+r'[ \t]+.*\n?','',body,flags=re.M|re.I)
        body+='  '+name+' '+value+'\n'
    return text[:found[0].start()]+body+text[found[0].end():] if found else text.rstrip()+'\n\n'+body


def build_changes(args):
    ops=Path(args.ops_root).expanduser()
    paths={'stations':ops/'tools/ollama-stations/stations.json','tunnels':ops/'tools/ollama-stations/tunnels.conf','ask':ops/'tools/ollama-stations/ask.py','gc':ops/'tools/gapcode-sessions/gc_sessions.py','provider':Path(args.gapcode_config).expanduser(),'ssh':Path(args.ssh_config).expanduser()}
    paths={k:p.resolve() for k,p in paths.items()}
    originals={k:p.read_text() if p.exists() else '' for k,p in paths.items()}
    data=json.loads(originals['stations'])
    existing=next((s for s in data['stations'] if s['id']==args.station),None)
    for station in data['stations']:
        if station['id']!=args.station and station.get('upstream')=='http://127.0.0.1:'+str(args.local_port):
            raise RegistrationError('local_port_already_registered')
    value=(existing or {})|{'id':args.station,'name':args.name,'upstream':'http://127.0.0.1:'+str(args.local_port),'timeout':args.request_timeout,'context':args.context}
    if existing:
        data['stations'][data['stations'].index(existing)]=value
    else:
        data['stations'].append(value)
    tunnels=originals['tunnels'].splitlines()
    tunnel_line=f'{args.station} {args.local_port} {args.alias} 127.0.0.1:11434'
    found=[i for i,line in enumerate(tunnels) if line.split() and line.split()[0]==args.station]
    if len(found)>1:
        raise RegistrationError('duplicate_tunnel_station')
    if found:
        tunnels[found[0]]=tunnel_line
    else:
        tunnels.append(tunnel_line)
    results={'stations':json.dumps(data,ensure_ascii=False,indent=2)+'\n','tunnels':'\n'.join(tunnels)+'\n','ask':update_ask(originals['ask'],args.station,args.model,args.context),'gc':update_gc(originals['gc'],args.station),'provider':update_provider(originals['provider'],args.station,args.source_provider,args.gateway),'ssh':update_ssh(originals['ssh'],args.alias,args.host,args.user,args.port,Path(args.key).expanduser())}
    return [(paths[key],originals[key],value) for key,value in results.items() if value!=originals[key]]


def apply_changes(changes,backup_root):
    # All parsing/validation completes before the first write; concurrent changes cause refusal.
    for path,original,_ in changes:
        if (path.read_text() if path.exists() else '')!=original:
            raise RegistrationError('concurrent_file_change')
    backup=Path(backup_root).expanduser()/(time.strftime('%Y%m%dT%H%M%SZ',time.gmtime())+'-'+uuid.uuid4().hex[:8])
    backup.mkdir(parents=True,mode=0o700)
    backup.chmod(0o700)
    saved=[]
    try:
        for index,(path,original,value) in enumerate(changes):
            if (path.read_text() if path.exists() else '')!=original:
                raise RegistrationError('concurrent_file_change')
            existed=path.exists()
            copy=backup/str(index)
            copy.write_text(original)
            copy.chmod(0o600)
            mode=path.stat().st_mode & 0o777 if existed else 0o600
            path.parent.mkdir(parents=True,exist_ok=True)
            with tempfile.NamedTemporaryFile('w',dir=path.parent,delete=False) as tmp:
                tmp.write(value)
                temporary=Path(tmp.name)
            temporary.chmod(mode)
            os.replace(temporary,path)
            saved.append((path,original,value,existed))
    except Exception:
        for path,original,value,existed in reversed(saved):
            if path.read_text()!=value:
                continue  # never overwrite a concurrent writer during rollback
            if existed:
                path.write_text(original)
            else:
                path.unlink()
        raise
    manifest=[{'path':str(path),'backup':str(i),'existed':existed} for i,(path,original,value,existed) in enumerate(saved)]
    (backup/'manifest.json').write_text(json.dumps(manifest))
    (backup/'manifest.json').chmod(0o600)
    return backup.name


def main(argv=None):
    parser=argparse.ArgumentParser(description=__doc__)
    for name in ('ops-root','station','alias','host','user','key','model'):
        parser.add_argument('--'+name,required=True)
    parser.add_argument('--context',type=int,required=True)
    parser.add_argument('--local-port',type=int,required=True)
    parser.add_argument('--port',type=int,default=22)
    parser.add_argument('--name',default='ایستگاه ثابت GPU سازمان هوشمند')
    parser.add_argument('--request-timeout',type=int,default=1200)
    parser.add_argument('--source-provider',default='ollama-office')
    parser.add_argument('--gateway',default='http://127.0.0.1:11400')
    parser.add_argument('--gapcode-config',default='~/.gapcode/config.toml')
    parser.add_argument('--ssh-config',default='~/.ssh/config')
    parser.add_argument('--backup-root',default='~/.local/state/ollama-register')
    parser.add_argument('--apply',action='store_true',help='otherwise dry-run; never restart services')
    args=parser.parse_args(argv)
    for field in ('station','alias','host','user','source_provider'):
        if not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_.-]*',getattr(args,field)):
            parser.error('invalid identifier')
    if any(c.isspace() for c in args.key) or not 1<=args.port<=65535 or not 1<=args.local_port<=65535 or args.context<1024 or args.request_timeout<=0:
        parser.error('invalid key path, port, context or timeout')
    if not re.fullmatch(r'https?://(?:127\.0\.0\.1|localhost)(?::\d+)?',args.gateway):
        parser.error('gateway must be loopback without credentials')
    changes=build_changes(args)
    result={'dry_run':not args.apply,'station':args.station,'changed_files':len(changes),'provider':'ollama-'+args.station,'context':args.context,'services_restarted':False}
    if args.apply and changes:
        result['backup']=apply_changes(changes,args.backup_root)
    print(json.dumps(result,ensure_ascii=False))
    return 0


if __name__=='__main__':
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(json.dumps({'error':str(exc) if isinstance(exc,RegistrationError) else type(exc).__name__}))
        raise SystemExit(1)
