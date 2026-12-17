// import { useEffect } from "react";
// import { useLocation } from "react-router-dom";

// const titles = {
//   "/": "Home | Segritech",
//   "/about": "About | Segritech",
//   "/contact": "Contact | Segritech",
//   "/careers": "Careers | Segritech",
//   "/faq": "FAQ | Segritech",
//   "/team": "Team | Segritech",
//   "/inspection-box/": "Inspection Box | Segritech",
//   "/privacy-policy": "Privacy Policy | Segritech",
//   "/products": "Products | Segritech",
//   "/explore": "Explore | Segritech",
//   "/insights": "Blog | Segritech",
// };

// function TitleManager() {
//   const location = useLocation();
//   const path = location.pathname;

//   useEffect(() => {
//     if (titles[path]) {
//       document.title = titles[path];
//     } 
//     else if (path.startsWith("/careers/job/")) {
//       document.title = "Job Details | Segritech";
//     } 
//     else if (path.startsWith("/careers/apply/")) {
//       document.title = "Apply Job | Segritech";
//     } 
//     else if (path.startsWith("/products/") && path.split("/").length === 3) {
//       document.title = "Product Category | Segritech";
//     } 
//     else if (path.startsWith("/products/") && path.split("/").length === 4) {
//       document.title = "Product Details | Segritech";
//     } 
//     else if (path.startsWith("/insights/")) {
//       document.title = "Blog Details | Segritech";
//     } 
//     else {
//       document.title = "Segritech";
//     }
//   }, [path]);

//   return null;
// }

// export default TitleManager;

import { useEffect } from "react";
import { useLocation } from "react-router-dom";

// ── Static route titles ────────────────────────────────────────────────────────
const STATIC_TITLES = {
  "/":               "Home | Segritech",
  "/about":          "About | Segritech",
  "/contact":        "Contact | Segritech",
  "/careers":        "Careers | Segritech",
  "/faq":            "FAQ | Segritech",
  "/team":           "Team | Segritech",
  "/inspection-box/":"Inspection Box | Segritech",
  "/privacy-policy": "Privacy Policy | Segritech",
  "/products":       "Products | Segritech",
  "/explore":        "Explore | Segritech",
  "/insights":       "Blog | Segritech",
};

// ── "size-graders" → "Size Graders" ──────────────────────────────────────────
function slugToTitle(slug) {
  if (!slug) return '';
  return slug
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

// ── Derive the best page title from the current path ─────────────────────────
function getTitle(path) {
  // Exact static match
  if (STATIC_TITLES[path]) return STATIC_TITLES[path];

  const parts = path.split('/').filter(Boolean);

  // /careers/job/5  →  "Job Details #5 | Segritech"
  if (path.startsWith('/careers/job/') && parts[2]) {
    return `Job Details #${parts[2]} | Segritech`;
  }

  // /careers/apply/5  →  "Apply for Job #5 | Segritech"
  if (path.startsWith('/careers/apply/') && parts[2]) {
    return `Apply for Job #${parts[2]} | Segritech`;
  }

  // /insights/my-blog-slug  →  "My Blog Slug | Blog | Segritech"
  if (path.startsWith('/insights/') && parts.length === 2) {
    return `${slugToTitle(parts[1])} | Blog | Segritech`;
  }

  // /products/size-graders  →  "Size Graders | Products | Segritech"
  if (path.startsWith('/products/') && parts.length === 2) {
    return `${slugToTitle(parts[1])} | Products | Segritech`;
  }

  // /products/size-graders/apple-grader  →  "Apple Grader | Size Graders | Segritech"
  if (path.startsWith('/products/') && parts.length === 3) {
    return `${slugToTitle(parts[2])} | ${slugToTitle(parts[1])} | Segritech`;
  }

  return 'Segritech';
}

// ── Component ─────────────────────────────────────────────────────────────────
function TitleManager() {
  const location = useLocation();

  useEffect(() => {
    document.title = getTitle(location.pathname);
  }, [location.pathname]);

  return null;
}

export default TitleManager;