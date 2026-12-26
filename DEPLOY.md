# Segritech – deploy on a NEW server (Ubuntu + nginx + gunicorn + PostgreSQL)

Replace `NEW_SERVER_IP` everywhere with your server's public IP.
Project folder assumed: `/home/ubuntu/segritech` (backend in `backend/`, React source in `frontend/`).

## 0. Where the old IP lives (this is everything you must change)
| Place | Old value | What to do |
|---|---|---|
| `backend/.env` → `ALLOWED_HOSTS` | `65.0.251.219, 13.200.249.200, 15.252.12.238` | replace with `NEW_SERVER_IP` |
| `backend/.env` → `EC2_API_URL` | `http://65.0.251.219:8000/...` | **delete the line** – no code uses it |
| DNS A-records `segritech.com` and `www` | old IP | point both to `NEW_SERVER_IP` |
| nginx | – | **nothing**, the new config has no IP |
| frontend | – | nothing, it only calls `/api/...` |

```bash
cd /home/ubuntu/segritech/backend
sed -i 's/^ALLOWED_HOSTS=.*/ALLOWED_HOSTS=NEW_SERVER_IP,segritech.com,www.segritech.com,127.0.0.1,localhost/' .env
sed -i '/^EC2_API_URL=/d' .env
```
CSRF trusted origins (`http://` and `https://` for every host above) are generated automatically, so admin login works on the IP and on the domain.

## 1. Server packages
```bash
sudo apt update
sudo apt install -y nginx postgresql python3-venv python3-pip libpq-dev certbot python3-certbot-nginx
# Node 20+ only needed if you build the frontend ON the server (or build on your laptop, see step 6)
```

## 2. Database (skip if you restore your old DB)
```bash
sudo -u postgres psql -c "CREATE USER segritech_user WITH PASSWORD 'YOUR_DB_PASSWORD';"
sudo -u postgres psql -c "CREATE DATABASE segritech OWNER segritech_user;"
```
Restoring old data: `pg_dump` on the old server, `psql` on the new one (then still run `migrate`, step 4).

## 3. Backend setup
```bash
cd /home/ubuntu/segritech/backend
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
# fruit-analysis ML (optional, large): pip install -r requirements-ml.txt
cp .env.example .env && nano .env     # fill SECRET_KEY, DB_PASSWORD, ALLOWED_HOSTS, email, tokens
```

## 4. Database tables + static files
```bash
source venv/bin/activate
python manage.py migrate                # includes new migrations: first/0004 (team members, "other" inquiry), analytics/0004 (auto-block)
python manage.py collectstatic --noinput
python manage.py createsuperuser        # admin login (first time only)
python manage.py check --deploy         # optional
```

## 5. Gunicorn as a service
`sudo nano /etc/systemd/system/segritech.service`
```ini
[Unit]
Description=Segritech gunicorn
After=network.target postgresql.service

[Service]
User=ubuntu
Group=www-data
WorkingDirectory=/home/ubuntu/segritech/backend
ExecStart=/home/ubuntu/segritech/backend/venv/bin/gunicorn segritech.wsgi:application --bind 127.0.0.1:8000 --workers 3 --timeout 120
Restart=always

[Install]
WantedBy=multi-user.target
```
```bash
sudo systemctl daemon-reload
sudo systemctl enable --now segritech
sudo systemctl status segritech --no-pager
curl -s http://127.0.0.1:8000/faq/ | head -c 200      # should print JSON
```
After every backend code/.env change: `sudo systemctl restart segritech`.

## 6. Frontend
Build on the server:
```bash
cd /home/ubuntu/segritech/frontend
npm ci && npm run build
sudo mkdir -p /var/www/html && sudo rm -rf /var/www/html/*
sudo cp -r dist/* /var/www/html/
```
(Or `npm run build` on your laptop and `scp -r dist/* ubuntu@NEW_SERVER_IP:/tmp/dist/`, then copy to `/var/www/html`.)
The same `vite.config.js` is used for dev and build – nothing to switch.

## 7. File permissions (the #1 cause of 403 / "brochure won't download")
nginx runs as `www-data` and must be able to walk into your home folder:
```bash
sudo chmod o+x /home/ubuntu /home/ubuntu/segritech /home/ubuntu/segritech/backend
sudo mkdir -p /home/ubuntu/segritech/backend/media
sudo chown -R ubuntu:www-data /home/ubuntu/segritech/backend/media /home/ubuntu/segritech/backend/staticfiles
sudo chmod -R u+rwX,g+rX,o+rX /home/ubuntu/segritech/backend/media /home/ubuntu/segritech/backend/staticfiles
sudo chmod -R g+w /home/ubuntu/segritech/backend/media      # gunicorn (ubuntu) uploads from admin
sudo chmod -R o+rX /var/www/html
```
Resumes stay private: nginx hands `/media/resumes/` to Django, which only serves it to logged-in admin users.

## 8. nginx
```bash
sudo cp segritech.conf /etc/nginx/sites-available/segritech
sudo ln -sf /etc/nginx/sites-available/segritech /etc/nginx/sites-enabled/segritech
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t                 # must say "syntax is ok" and "test is successful"
sudo systemctl reload nginx
```
If your folders differ from `/home/ubuntu/segritech` or `/var/www/html`, change only the 3 paths in the file.

## 9. Open the firewall (AWS EC2 → Security Group)
Inbound: TCP 22 (your IP), 80 and 443 (anywhere). **Do not open 8000** – gunicorn is only reachable via nginx.

## 10. DNS, then HTTPS
Point the A-records of `segritech.com` and `www.segritech.com` to `NEW_SERVER_IP`, wait until `dig +short segritech.com` shows it, then:
```bash
sudo certbot --nginx -d segritech.com -d www.segritech.com
```
Then edit `backend/.env`:
```
CSRF_COOKIE_SECURE=True
SESSION_COOKIE_SECURE=True
```
and `sudo systemctl restart segritech`.
(Keep them `False` until SSL works, otherwise admin login fails on plain http.)

## 11. Smoke test
```bash
curl -I  http://NEW_SERVER_IP/                       # 200, the site
curl -s  http://NEW_SERVER_IP/api/faq/ | head -c 200  # JSON
curl -I  http://NEW_SERVER_IP/admin/login/            # 200
curl -I  http://NEW_SERVER_IP/static/admin/css/base.css   # 200 (admin styling)
curl -I  http://NEW_SERVER_IP/media/resumes/x.pdf     # 404 / not public
```
Then log in at `/admin/`, upload a product image + brochure, reload the website: it appears immediately (API answers are never cached) and the brochure downloads.

## Troubleshooting
| Symptom | Cause / fix |
|---|---|
| Admin login: "CSRF verification failed" | `ALLOWED_HOSTS` missing the host you typed in the browser; or `*_COOKIE_SECURE=True` while on http. Fix `.env`, restart gunicorn. |
| 400 Bad Request on everything | host not in `ALLOWED_HOSTS` |
| 502 Bad Gateway | gunicorn down: `sudo journalctl -u segritech -n 50` |
| 403 on images/brochures/admin css | step 7 permissions |
| Admin looks unstyled | forgot `collectstatic` |
| Upload fails (413) | file > 50 MB: raise `client_max_body_size` |
| Site shows old version after deploy | hard refresh; `index.html` is never cached, hashed assets are |
| Logs | `sudo tail -f /var/log/nginx/error.log` and `journalctl -u segritech -f` |
