<div align="center">

# 🌿 SegriTech

### *Pioneering the Future of Agriculture through AI & Robotics*

> Revolutionizing quality assessment through intelligent automation —  
> precise, efficient grading solutions for fresh produce.

[![Django](https://img.shields.io/badge/Django-4.x-092E20?style=for-the-badge&logo=django&logoColor=white)](https://djangoproject.com)
[![React](https://img.shields.io/badge/React-18.x-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://reactjs.org)
[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python&logoColor=white)](https://python.org)
[![Three.js](https://img.shields.io/badge/Three.js-r146-000000?style=for-the-badge&logo=threedotjs&logoColor=white)](https://threejs.org)
[![AWS S3](https://img.shields.io/badge/AWS_S3-Media-FF9900?style=for-the-badge&logo=amazons3&logoColor=white)](https://aws.amazon.com/s3/)
[![License](https://img.shields.io/badge/License-Private-red?style=for-the-badge)](.)

</div>

---

## 📋 Table of Contents

- [About the Project](#-about-the-project)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Prerequisites](#-prerequisites)
- [Getting Started](#-getting-started)
  - [1 · Clone the Repository](#1--clone-the-repository)
  - [2 · Backend Setup — Django](#2--backend-setup--django)
  - [3 · Frontend Setup — React](#3--frontend-setup--react)
- [Environment Variables](#-environment-variables)
- [Running the Project](#-running-the-project)
- [Pages & Routes](#-pages--routes)
- [API Endpoints](#-api-endpoints)
- [Static & Media Files](#-static--media-files)
- [3D Model Notes](#-3d-model-notes)
- [Known Gotchas](#-known-gotchas)
- [Deployment](#-deployment)

---

## 🌱 About the Project

SegriTech is an agri-tech startup building AI-powered sorting and grading machines for fruits and vegetables. This repo is the **full-stack website** — a Django backend that owns all content, APIs, and the admin panel, with a React SPA as the public-facing frontend.

**What the site covers:**

- Interactive 3D viewer of the physical sorting machine (Three.js + DRACO-compressed GLB)
- Product showcase — Inspection Box, Sorting Machines
- Insights / Blog with reading-progress bar and related posts
- Careers — job listings + application form
- Testimonials (text cards + video)
- Logo/partner slider and media-coverage slider (Swiper.js)
- FAQ accordion
- Contact

---

## 🛠 Tech Stack

| Layer | Technology |
|---|---|
| **Frontend framework** | React 18, React Router v6 |
| **3D rendering** | Three.js r146, GLTFLoader, **DRACOLoader**, OrbitControls |
| **Sliders** | Swiper.js (with `Autoplay` module) |
| **Scroll animations** | AOS (Animate On Scroll) |
| **Styling** | Per-page CSS files + inline styles (preserved from Django templates) |
| **Icons** | Font Awesome 5 (CDN) |
| **Backend framework** | Django 4.x |
| **REST** | Django views returning `JsonResponse` (no DRF) |
| **Media storage** | AWS S3 (`segritech-media` bucket, `ap-south-1`) |
| **Hero video** | AWS S3 (`main_video.mp4`) |
| **Database** | SQLite (dev) / PostgreSQL (prod) |
| **CORS** | `django-cors-headers` |

---

## 📁 Project Structure

```
segritech/
│
├── 📂 backend/                          ← Django project root
│   │
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env                             ← YOU create this (see below)
│   │
│   ├── 📂 segritech/                    ← Django config package
│   │   ├── settings.py
│   │   ├── urls.py                      ← Root URL config
│   │   ├── wsgi.py
│   │   └── asgi.py
│   │
│   ├── 📂 core/                         ← Home, About, Contact, FAQ app
│   │   ├── models.py
│   │   ├── views.py
│   │   ├── urls.py
│   │   └── templates/
│   │       └── core/
│   │           └── (legacy Django templates — replaced by React)
│   │
│   ├── 📂 blog/                         ← Insights / Blog app
│   │   ├── models.py                    ← BlogPost model (category is CharField, NOT ForeignKey)
│   │   ├── views.py                     ← blog_list, blog_detail, featured_blogs_api
│   │   ├── urls.py
│   │   └── admin.py
│   │
│   ├── 📂 products/                     ← Products app
│   │   ├── models.py
│   │   ├── views.py
│   │   └── urls.py
│   │
│   ├── 📂 careers/                      ← Jobs & applications app
│   │   ├── models.py                    ← Job, JobApplication models
│   │   ├── views.py                     ← job_list, job_detail, apply_job
│   │   └── urls.py
│   │
│   └── 📂 static/                       ← Committed static assets
│       ├── 📂 images/
│       │   ├── home_page_team.jpg
│       │   ├── small_lo.png             ← Favicon
│       │   └── default-avatar.svg       ← Fallback author photo
│       ├── 📂 logos/                    ← 9 partner/client logos
│       │   ├── client-1-bg-removed-Pacdora.png
│       │   ├── client-2-bg-removed-Pacdora.png
│       │   └── … client-3 through client-9
│       ├── 📂 logo/                     ← Media-coverage outlet logos
│       │   ├── leads_on_trees_logo-removebg-preview.png
│       │   ├── The-New-Indian-Express-Logo-removebg-preview.png
│       │   ├── hindu_business_line-removebg-preview (1).png
│       │   ├── fate_new.png
│       │   └── startup_hyd_logo-removebg-preview.png
│       ├── 📂 web/
│       │   └── inspection_box.jpg
│       ├── 📂 video/
│       │   ├── 1234.mp4                 ← Smart-detection demo
│       │   └── testimonial.mp4          ← Customer video testimonial
│       └── 📂 models/
│           └── main_assembly_5.glb      ← DRACO-compressed 3D model ⚠️
│
└── 📂 frontend/                         ← React app (Vite)
    │
    ├── package.json
    ├── vite.config.js
    ├── index.html
    ├── .env                             ← YOU create this (see below)
    │
    └── 📂 src/
        ├── main.jsx                     ← React entry point
        ├── App.jsx                      ← BrowserRouter + all routes
        │
        ├── 📂 styles/                   ← Global / shared CSS
        │   ├── style.css
        │   ├── blog_details.css
        │   └── …
        │
        └── 📂 components/
            │
            ├── 📂 Navigation/
            │   ├── Navigation.jsx
            │   └── Navigation.css
            │
            ├── 📂 Footer/
            │   ├── Footer.jsx
            │   └── Footer.css
            │
            ├── 📂 Home/
            │   ├── Home.jsx             ← Hero · 3D model · Sliders · Blogs · Testimonials
            │   ├── Home.css
            │   └── ModelErrorBoundary.jsx   ← React Error Boundary for the 3D section
            │
            ├── 📂 About/
            │   ├── About.jsx
            │   └── About.css
            │
            ├── 📂 Products/
            │   ├── ProductCategory.jsx
            │   ├── ProductDetail.jsx
            │   └── Products.css
            │
            ├── 📂 Careers/
            │   ├── Careers.jsx          ← Job listings
            │   ├── JobDetail.jsx        ← Single job description
            │   ├── ApplyJob.jsx         ← Application form
            │   └── Careers.css
            │
            ├── 📂 Blog/
            │   ├── BlogList.jsx         ← /insights — paginated list
            │   ├── BlogDetail.jsx       ← /insights/:slug — full article
            │   └── Blog.css
            │
            └── 📂 FAQ/
                ├── FAQ.jsx
                └── FAQ.css
```

---

## ✅ Prerequisites

```bash
python --version    # 3.10 or higher
node --version      # 18 or higher
npm --version       # 9 or higher
git --version
```

---

## 🚀 Getting Started

### 1 · Clone the Repository

```bash
git clone https://github.com/your-org/segritech.git
cd segritech
```

---

### 2 · Backend Setup — Django

```bash
# Move into the backend folder
cd backend

# Create and activate a virtual environment
python -m venv venv

# macOS / Linux
source venv/bin/activate

# Windows
venv\Scripts\activate
```

#### Install Python dependencies

```bash
pip install -r requirements.txt
```

`requirements.txt` includes:

```
django>=4.2
django-cors-headers
django-storages
boto3
Pillow
python-decouple
```

#### Create the `.env` file

Create `backend/.env` with:

```env
SECRET_KEY=your-django-secret-key-here
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# AWS S3 — needed for media file uploads
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_STORAGE_BUCKET_NAME=segritech-media
AWS_S3_REGION_NAME=ap-south-1

# Allow React dev server to call Django
CORS_ALLOWED_ORIGINS=http://localhost:5173,http://localhost:3000
```

#### Run migrations and create superuser

```bash
python manage.py makemigrations
python manage.py migrate
python manage.py createsuperuser
```

#### Collect static files

```bash
python manage.py collectstatic --noinput
```

#### (Optional) Seed a test featured blog post

```bash
python manage.py shell
```

```python
from blog.models import BlogPost
from django.utils import timezone

BlogPost.objects.create(
    title="AI in Post-Harvest Agriculture",
    slug="ai-post-harvest-agriculture",
    excerpt="How AI is changing the way we grade and sort fresh produce.",
    content="<p>Full article content goes here...</p>",
    author_name="SegriTech Team",
    author_title="Agricultural AI Experts",
    is_published=True,
    is_featured=True,       # ← must be True to appear on the homepage
    published_at=timezone.now()
)
print("Done ✅")
exit()
```

#### Start the Django dev server

```bash
python manage.py runserver
# Running at http://127.0.0.1:8000
```

---

### 3 · Frontend Setup — React

> Open a **new terminal** — keep Django running in the first one.

```bash
# From the repo root
cd frontend

# Install all JS dependencies
npm install
```

Key packages pulled in by `npm install`:

```
react                  react-dom              react-router-dom
three                  ← 3D model (GLTFLoader + DRACOLoader + OrbitControls)
swiper                 ← Logo slider and media-coverage slider
aos                    ← Scroll-reveal animations
```

#### Create the `.env` file

Create `frontend/.env` with:

```env
VITE_API_BASE_URL=http://127.0.0.1:8000
```

#### Start the React dev server

```bash
npm run dev
# Running at http://localhost:5173
```

---

## 🔑 Environment Variables

### `backend/.env`

| Variable | Required | Purpose |
|---|---|---|
| `SECRET_KEY` | ✅ | Django secret key |
| `DEBUG` | ✅ | `True` in dev, `False` in prod |
| `ALLOWED_HOSTS` | ✅ | Comma-separated hostnames |
| `AWS_ACCESS_KEY_ID` | ⚠️ | S3 media uploads |
| `AWS_SECRET_ACCESS_KEY` | ⚠️ | S3 media uploads |
| `AWS_STORAGE_BUCKET_NAME` | ⚠️ | `segritech-media` |
| `AWS_S3_REGION_NAME` | ⚠️ | `ap-south-1` |
| `CORS_ALLOWED_ORIGINS` | ✅ | React origin(s) |

### `frontend/.env`

| Variable | Required | Purpose |
|---|---|---|
| `VITE_API_BASE_URL` | ✅ | Django base URL |

---

## ▶️ Running the Project

You need **two terminals** open at the same time:

```bash
# ── Terminal 1 — Django ──────────────────────────────────────
cd backend
source venv/bin/activate          # Windows: venv\Scripts\activate
python manage.py runserver
# → http://127.0.0.1:8000

# ── Terminal 2 — React ──────────────────────────────────────
cd frontend
npm run dev
# → http://localhost:5173
```

Open **http://localhost:5173** in your browser.  
Django admin is at **http://127.0.0.1:8000/admin**.

---

## 📄 Pages & Routes

| Page | React route | Component | What it shows |
|---|---|---|---|
| **Home** | `/` | `Home.jsx` | Hero video · 3D model · Blogs · Testimonials · Media |
| **About** | `/about` | `About.jsx` | Story, team, values |
| **Products** | `/products` | `ProductCategory.jsx` | Category listing |
| **Product Detail** | `/products/:slug` | `ProductDetail.jsx` | Individual product |
| **Inspection Box** | `/products/inspection-box` | `ProductDetail.jsx` | Hero product |
| **Careers** | `/careers` | `Careers.jsx` | All open roles |
| **Job Detail** | `/careers/:id` | `JobDetail.jsx` | Single job desc |
| **Apply** | `/careers/:id/apply` | `ApplyJob.jsx` | Application form |
| **Insights** | `/insights` | `BlogList.jsx` | Paginated blog list |
| **Blog Post** | `/insights/:slug` | `BlogDetail.jsx` | Full article |
| **FAQ** | `/faq` | `FAQ.jsx` | Accordion FAQ |

`App.jsx` wires these up like this:

```jsx
<BrowserRouter>
  <Navigation />
  <Routes>
    <Route path="/"                  element={<Home />} />
    <Route path="/about"             element={<About />} />
    <Route path="/products"          element={<ProductCategory />} />
    <Route path="/products/:slug"    element={<ProductDetail />} />
    <Route path="/careers"           element={<Careers />} />
    <Route path="/careers/:id"       element={<JobDetail />} />
    <Route path="/careers/:id/apply" element={<ApplyJob />} />
    <Route path="/insights"          element={<BlogList />} />
    <Route path="/insights/:slug"    element={<BlogDetail />} />
    <Route path="/faq"               element={<FAQ />} />
  </Routes>
  <Footer />
</BrowserRouter>
```

---

## 🔌 API Endpoints

All endpoints live on the Django server (`http://127.0.0.1:8000`).  
They return `JsonResponse` — no DRF, plain Django views.

### Blog / Insights

```
GET  /insights/                        → paginated blog list
GET  /insights/?page=2                 → page 2
GET  /insights/<slug>/                 → single post + related posts
GET  /insights/api/featured-blogs/     → 3 featured posts (used by Home.jsx)
```

**`/insights/api/featured-blogs/` response shape:**

```json
{
  "featured_blogs": [
    {
      "id": 1,
      "title": "AI in Post-Harvest Agriculture",
      "slug": "ai-post-harvest-agriculture",
      "excerpt": "How AI is changing…",
      "author_name": "SegriTech Team",
      "author_title": "Agricultural AI Experts",
      "author_image": "http://127.0.0.1:8000/media/authors/photo.jpg",
      "featured_image": "http://127.0.0.1:8000/media/blog/cover.jpg",
      "published_at": "2025-01-15T10:00:00Z",
      "category": "Technology"
    }
  ],
  "success": true
}
```

**`/insights/<slug>/` response shape:**

```json
{
  "blog_post": {
    "id": 1,
    "title": "…",
    "slug": "…",
    "content": "<p>HTML content…</p>",
    "excerpt": "…",
    "author_name": "…",
    "author_title": "…",
    "author_image": "http://127.0.0.1:8000/media/…",
    "featured_image": "http://127.0.0.1:8000/media/…",
    "published_at": "…",
    "updated_at": "…",
    "category": "Technology",
    "views_count": 42,
    "external_url": "https://linkedin.com/…"
  },
  "related_posts": [ … ]
}
```

### Products

```
GET  /products/            → category list
GET  /products/<slug>/     → product detail
GET  /inspection_box/      → Inspection Box page
```

### Careers

```
GET   /careers/                 → job listings
GET   /careers/<id>/            → single job
POST  /careers/<id>/apply/      → submit application form
```

---

## 🖼 Static & Media Files

### Static files — committed to git, served from `backend/static/`

```
static/
├── images/
│   ├── home_page_team.jpg
│   ├── small_lo.png              ← favicon
│   └── default-avatar.svg        ← fallback when author photo is missing
├── logos/                         ← client-1 … client-9 (partner logo slider)
├── logo/                          ← media-coverage outlet logos
├── web/
│   └── inspection_box.jpg
├── video/
│   ├── 1234.mp4                  ← Smart Detection demo (homepage)
│   └── testimonial.mp4           ← Customer testimonial (homepage)
└── models/
    └── main_assembly_5.glb       ← DRACO-compressed 3D model
```

### Media files — user uploads, **not** committed to git

```
media/                             ← created by Django on first upload
├── blog/                          ← blog featured images
├── authors/                       ← author profile photos
├── products/                      ← product images
└── careers/                       ← job-related assets
```

**Django settings required for dev (media serving):**

```python
# settings.py
MEDIA_URL  = '/media/'
MEDIA_ROOT = os.path.join(BASE_DIR, 'media')
```

```python
# urls.py  (development only)
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    # … all your url patterns …
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
```

---

## 🧊 3D Model Notes

The homepage renders an interactive 3D model of the SegriTech sorting machine.

| Property | Value |
|---|---|
| File | `main_assembly_5.glb` |
| Format | Binary GLTF |
| Compression | **DRACO** (critical — see below) |
| Served from | `/static/models/main_assembly_5.glb` |
| DRACO decoder | Google CDN — no local copy needed |

**Why DRACOLoader is required** — the GLB was exported with DRACO mesh compression. Without it you get:

```
THREE.GLTFLoader: No DRACOLoader instance provided.
```

**The fix (already in `Home.jsx`):**

```js
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader';
import { GLTFLoader }  from 'three/examples/jsm/loaders/GLTFLoader';

const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
dracoLoader.setDecoderConfig({ type: 'js' });

const loader = new GLTFLoader();
loader.setDRACOLoader(dracoLoader);   // ← this line is the fix
loader.load('/static/models/main_assembly_5.glb', (gltf) => { … });
```

**3D viewer controls**

| Control | How |
|---|---|
| Rotate | Click and drag |
| Zoom | Scroll wheel |
| Pan | Right-click drag |
| Reset View button | Snaps camera to default position |
| Auto Rotate button | Toggles slow spin |
| Fullscreen button | Native browser fullscreen |

---

## ⚠️ Known Gotchas

### 1 — `category` is a `CharField`, not a `ForeignKey`

```python
# blog/models.py
category = models.CharField(max_length=50, choices=CATEGORY_CHOICES)
```

Always serialize it as:

```python
"category": blog.get_category_display()   # ✅
# NOT:  blog.category.id                  # ❌ will 500
# NOT:  blog.category.name                # ❌ will 500
```

---

### 2 — Blog route is `/insights/`, not `/blog/`

All internal React links must use `/insights/`:

```jsx
<Link to={`/insights/${post.slug}`}>Read More</Link>   // ✅
<Link to={`/blog/${post.slug}`}>Read More</Link>        // ❌
```

The API endpoint for featured blogs is:

```
/insights/api/featured-blogs/     ✅
/api/featured-blogs/              ❌  (404)
```

---

### 3 — Media image URLs need the full host prefix in dev

React and Django run on different ports, so relative `/media/` paths break.  
The `getImageUrl` helper in each component handles this:

```js
const getImageUrl = (path) => {
    if (!path) return '/static/images/default-avatar.svg';
    if (path.startsWith('http')) return path;
    if (path.startsWith('/media/')) return `http://127.0.0.1:8000${path}`;
    return path;
};
```

Always use `request.build_absolute_uri(obj.image.url)` in Django API views so the URL is already absolute in the JSON response.

---

### 4 — Swiper requires the `Autoplay` module imported explicitly

```js
import Swiper from 'swiper';
import { Autoplay } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/autoplay';

new Swiper('#logoSwiper', {
    modules: [Autoplay],          // ← must pass it here
    autoplay: { delay: 0 },
    loop: true,
    speed: 2500,
});
```

---

### 5 — CORS errors between React and Django

Install and wire up `django-cors-headers`:

```bash
pip install django-cors-headers
```

```python
# settings.py
INSTALLED_APPS = [
    'corsheaders',
    …
]

MIDDLEWARE = [
    'corsheaders.middleware.CorsMiddleware',   # ← must be first
    'django.middleware.common.CommonMiddleware',
    …
]

CORS_ALLOWED_ORIGINS = [
    'http://localhost:5173',
    'http://localhost:3000',
]
```

---

## 🚢 Deployment

### Build the React app

```bash
cd frontend
npm run build
# Output goes to frontend/dist/
```

### Django production settings (excerpt)

```python
DEBUG = False
ALLOWED_HOSTS = ['segritech.com', 'www.segritech.com']

# Serve static files via WhiteNoise or upload to S3
STATICFILES_STORAGE  = 'storages.backends.s3boto3.S3StaticStorage'
DEFAULT_FILE_STORAGE = 'storages.backends.s3boto3.S3Boto3Storage'

DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME':     os.getenv('DB_NAME'),
        'USER':     os.getenv('DB_USER'),
        'PASSWORD': os.getenv('DB_PASSWORD'),
        'HOST':     os.getenv('DB_HOST'),
        'PORT':     '5432',
    }
}
```

### nginx config (example)

```nginx
server {
    listen 80;
    server_name segritech.com www.segritech.com;

    # Serve the React SPA
    location / {
        root /var/www/segritech/dist;
        try_files $uri $uri/ /index.html;
    }

    # Proxy API traffic to Django / gunicorn
    location /insights/ { proxy_pass http://127.0.0.1:8000; }
    location /products/  { proxy_pass http://127.0.0.1:8000; }
    location /careers/   { proxy_pass http://127.0.0.1:8000; }
    location /admin/     { proxy_pass http://127.0.0.1:8000; }
    location /static/    { proxy_pass http://127.0.0.1:8000; }

    location /media/ {
        alias /var/www/segritech/media/;
    }
}
```

### GitHub Actions CI (example `.github/workflows/deploy.yml`)

```yaml
name: Deploy SegriTech

on:
  push:
    branches: [main]

jobs:
  build-frontend:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Setup Node
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
          cache-dependency-path: frontend/package-lock.json

      - name: Install & Build
        working-directory: frontend
        run: |
          npm ci
          npm run build
        env:
          VITE_API_BASE_URL: ${{ secrets.API_BASE_URL }}

      - name: Upload dist to server
        uses: appleboy/scp-action@v0.1.7
        with:
          host: ${{ secrets.SERVER_HOST }}
          username: ${{ secrets.SERVER_USER }}
          key: ${{ secrets.SERVER_SSH_KEY }}
          source: "frontend/dist/*"
          target: "/var/www/segritech"

  deploy-backend:
    runs-on: ubuntu-latest
    needs: build-frontend
    steps:
      - name: SSH & restart Django
        uses: appleboy/ssh-action@v1.0.3
        with:
          host: ${{ secrets.SERVER_HOST }}
          username: ${{ secrets.SERVER_USER }}
          key: ${{ secrets.SERVER_SSH_KEY }}
          script: |
            cd /var/www/segritech/backend
            source venv/bin/activate
            git pull origin main
            pip install -r requirements.txt
            python manage.py migrate --noinput
            python manage.py collectstatic --noinput
            sudo systemctl restart gunicorn
```

---

## 📬 Contact

| | |
|---|---|
| 🌐 Website | [segritech.com](https://segritech.com) |
| 💬 WhatsApp | [+91 90148 09973](https://wa.me/919014809973) |
| 💼 LinkedIn | [SegriTech](https://linkedin.com/company/segritech) |

---

<div align="center">

Made with 🌱 by the **SegriTech Team**  
*Agrideeptech — crafting intelligent machines for agri efficiency*

</div>