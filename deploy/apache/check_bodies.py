"""Proves that the vhost body passes the root helper's allowlist before anyone runs
`sudo vinci-site apply`. Loads validate_body() from deploy/shared-host/root/vinci-site (a Python
script without .py) and runs it with the same site shape the helper keeps in its registry.

    python3 -I deploy/apache/check_bodies.py        exit 0 = every body accepted

It also checks properties the body must keep (API proxy to 127.0.0.1:3032, 404 page, prerendered
routes, cache and security headers, a CSP whose only third parties are the Google Analytics and Meta Pixel hosts, an unconditional mod_remoteip
block) so an edit cannot silently drop them, and that the validator refuses the body for a site
without port 3032.
"""
import importlib.machinery
import importlib.util
import os
import re
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
HELPER = os.path.join(HERE, '..', 'shared-host', 'root', 'vinci-site')

SITES = {
    'keyonduty.body.conf': {
        'domains': ['keyonduty.com', 'www.keyonduty.com'],
        'ports': [3032],
        'must_contain': [
            'DirectorySlash Off',
            'ErrorDocument 404 /404.html',
            'RewriteRule ^/(.+)$ %{DOCUMENT_ROOT}/$1/index.html [L]',
            'ProxyPass        /api/ http://127.0.0.1:3032/api/',
            'ProxyPassReverse /api/ http://127.0.0.1:3032/api/',
            'public, max-age=31536000, immutable',
            'Strict-Transport-Security',
            'X-Content-Type-Options',
            'Content-Security-Policy',
            'DEFLATE',
            'RemoteIPHeader CF-Connecting-IP',
            'RequestHeader unset X-Forwarded-For',
        ],
    },
}


def load_helper():
    loader = importlib.machinery.SourceFileLoader('vinci_site', HELPER)
    spec = importlib.util.spec_from_loader('vinci_site', loader)
    module = importlib.util.module_from_spec(spec)
    sys.dont_write_bytecode = True
    loader.exec_module(module)
    return module


# The only third parties the CSP may name: what gtag.js (Google Analytics 4) and the Meta Pixel need, per directive.
_GA_COLLECT = {'https://*.google-analytics.com', 'https://www.googletagmanager.com'}
CSP_THIRD_PARTIES = {
    'script-src': {'https://www.googletagmanager.com', 'https://connect.facebook.net'},
    'connect-src': _GA_COLLECT
    | {'https://*.analytics.google.com', 'https://connect.facebook.net', 'https://www.facebook.com'},
    'img-src': _GA_COLLECT | {'https://www.facebook.com'},
}


def check_csp(body):
    m = re.search(r'Content-Security-Policy "([^"]+)"', body)
    if not m:
        raise AssertionError('no Content-Security-Policy header')
    for directive in m.group(1).split(';'):
        name, *sources = directive.split()
        hosts = [s for s in sources if re.match(r'(?:https?:|wss?:)//|\*', s)]
        extra = sorted(set(hosts) - CSP_THIRD_PARTIES.get(name, set()))
        if extra or len(hosts) != len(set(hosts)):
            raise AssertionError(f'CSP {name} allows third parties beyond Google Analytics and the Meta Pixel: {extra or hosts}')
    if "default-src 'self'" not in m.group(1) or "frame-ancestors 'none'" not in m.group(1):
        raise AssertionError("CSP needs default-src 'self' and frame-ancestors 'none'")


def check_no_cache(body):
    for name in ('\\.html$', 'sw\\.js', 'manifest\\.webmanifest'):
        if name not in body:
            raise AssertionError(f'no no-cache rule for {name}')


def check_asset_cache(body):
    """Long immutable cache only for hashed (/assets/) and versioned brand files (name-v2.png under
    /brand/ or /og/); fixed-name files (photos, /favicon.ico, an unversioned brand file) revalidate
    within the hour. A 7-day cache on fixed names kept the old logo for a week after the rebrand."""
    if 'max-age=604800' in body:
        raise AssertionError('7-day cache on fixed-name files: use max-age=3600, must-revalidate')
    rules = re.findall(r'<LocationMatch "([^"]+)">\s*Header set Cache-Control "([^"]+)"', body)
    def cache_for(path):
        hit = None
        for pattern, value in rules:  # later sections win, as in Apache's merge
            if re.search(pattern, path):
                hit = value
        return hit
    expect = {
        '/assets/index-3f2a1b.js': 'immutable',
        '/brand/logo-mark-v2.svg': 'immutable',
        '/brand/opt/logo-light-256-v2.webp': 'immutable',
        '/og/og-default-v12.png': 'immutable',
        '/brand/logo-mark.svg': 'max-age=3600',
        '/og/og-default.png': 'max-age=3600',
        '/img/hero-night-800.avif': 'max-age=3600',
    }
    for path, want in expect.items():
        got = cache_for(path) or ''
        if want not in got:
            raise AssertionError(f'{path}: Cache-Control {got!r}, expected {want}')
    if not re.search(r'<FilesMatch "\^favicon[^"]*">\s*Header set Cache-Control "public, max-age=3600, must-revalidate"', body):
        raise AssertionError('/favicon.ico must revalidate within the hour (fixed name)')


def check_remoteip_unconditional(body):
    """RemoteIP* must not sit inside any <IfModule>: without mod_remoteip the API would see only
    Cloudflare's addresses (shared rate-limit buckets, wrong consent IPs) and Apache would not say
    so. Unwrapped, a missing module fails `apache2ctl configtest` instead."""
    depth = 0
    for n, line in enumerate(body.splitlines(), 1):
        stripped = line.split('#', 1)[0].strip()
        if re.match(r'(?i)^<IfModule\b', stripped):
            depth += 1
        elif re.match(r'(?i)^</IfModule>', stripped):
            depth -= 1
        elif re.match(r'(?i)^RemoteIP', stripped) and depth > 0:
            raise AssertionError(f'line {n}: {stripped.split()[0]} inside <IfModule> (must be unconditional)')


def main():
    helper = load_helper()
    failures = 0
    for name, site in SITES.items():
        with open(os.path.join(HERE, name), encoding='utf-8') as f:
            body = f.read()
        try:
            helper.validate_body(body, {'domains': site['domains'], 'ports': site['ports']})
            missing = [s for s in site['must_contain'] if s not in body]
            if missing:
                raise AssertionError(f'missing: {missing}')
            check_csp(body)
            check_no_cache(body)
            check_asset_cache(body)
            check_remoteip_unconditional(body)
            # The proxy must refuse any other port: same body for a site without 3032 is rejected.
            try:
                helper.validate_body(body, {'domains': site['domains'], 'ports': [3027]})
            except helper.Refused:
                pass
            else:
                raise AssertionError('validator accepted the body for a site without port 3032')
            print(f'ok   {name}')
        except (helper.Refused, AssertionError) as e:
            failures += 1
            print(f'FAIL {name}: {e}')
    return 1 if failures else 0


if __name__ == '__main__':
    sys.exit(main())
