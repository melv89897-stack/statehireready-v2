import hmac, secrets, time, threading
from http.cookies import SimpleCookie, CookieError
from urllib.parse import parse_qs

sessions = {}
lock = threading.Lock()
cookie_name = "__Host-preview"

def authorized(req, password):
    if not password:
        return True
    cookies = SimpleCookie()
    try:
        cookies.load(req.headers.get("Cookie", ""))
    except CookieError:
        cookies.clear()
    token = cookies[cookie_name].value if cookie_name in cookies else ""
    now = time.monotonic()
    with lock:
        if sessions.get(token, 0) > now and req.path != "/signin":
            return True
    if req.path == "/signin" and req.command == "POST":
        if req.headers.get("Sec-Fetch-Site", "same-origin") != "same-origin":
            req.send_error(403)
            return False
        try:
            size = int(req.headers.get("Content-Length", "0"))
            if not 0 < size <= 4096 or req.headers.get_content_type() != "application/x-www-form-urlencoded":
                raise ValueError
            value = parse_qs(req.rfile.read(size).decode()).get("password", [""])[0]
        except ValueError:
            req.send_error(400)
            return False
        if hmac.compare_digest(value.strip().encode(), password.strip().encode()):
            token = secrets.token_urlsafe(32)
            with lock:
                for old in list(sessions):
                    if sessions[old] <= now:
                        del sessions[old]
                sessions[token] = now + 28800
            req.send_response(303)
            req.send_header("Location", "/")
            req.send_header("Set-Cookie", f"{cookie_name}={token}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=28800")
            req.send_header("Cache-Control", "no-store")
            req.end_headers()
            return False
        message = '<p role="alert">That password didn’t match. Check Caps Lock and try the preview password saved in Render.</p>'
    elif req.command in ("GET","HEAD") and req.path.split("?")[0] in ("/","/index.html","/signin"):
        message = ""
    else:
        req.reply(401, {"error":"Your preview session has ended. Reload the page to sign in."})
        return False
    body = ("""<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>StateHireReady · Preview</title>
<style>body{background:#f2f8f7;color:#12334a;font:17px/1.5 system-ui;margin:0;padding:12vh 5vw}main{background:white;max-width:400px;margin:auto;padding:clamp(20px,5vw,42px);border:1px solid #cededb;border-radius:20px}b{color:#076c61}h1{font-size:28px}input,button{width:100%;padding:13px;font:inherit;border-radius:9px;border:1px solid #789;background:white;box-sizing:border-box;margin-top:8px}button{background:#066e61;color:white;cursor:pointer;margin-top:20px;font-weight:bold}[role=alert]{color:#a32612}small{display:block;margin-top:18px}</style>
<main><b>StateHireReady</b><h1>Open the private preview</h1>""" + message + """
<form method=post action="/signin"><label>Preview password<input type=password name=password required autofocus autocomplete=current-password></label><button>Open preview</button></form>
<small>Use the password set for this preview. Keep your Render login and OpenAI key private.</small></main></html>""").encode()
    req.send_response(401 if message else 200)
    req.send_header("Content-Type","text/html; charset=utf-8")
    req.send_header("Content-Security-Policy","default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'")
    req.send_header("Cache-Control","no-store")
    req.end_headers()
    if req.command != "HEAD":
        req.wfile.write(body)
    return False
