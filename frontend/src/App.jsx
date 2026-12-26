import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import TitleManager from "./TitleManager";
import AnalyticsTracker from "./components/VisitLogger";
import CookieBanner from "./components/SiteNotice";        

import Home from "./pages/Home";
import PrivacyPolicy from "./pages/privacy";
import About from "./pages/about";
import Contact from "./pages/contact";
import Faqs from "./pages/faq";
import Base from "./components/base";
import InspectionBox from "./pages/inspection_box";
import ApplyJob from "./pages/apply_job";
import JobDetail from "./pages/job_detail";
import Careers from "./pages/careers";
import Team from "./pages/team";
import Products from "./pages/products";
import ProductCategory from "./pages/product_category";
import ProductDetail from "./components/product_detail";
import BlogList from "./pages/blog_list";
import BlogDetails from "./pages/blog_details";
import Explore from "./pages/explore";
import AnalyticsDashboard from "./pages/AdminDashboard";
import ExploreComingSoon from "./pages/explore_coming_soon";
import "./index.css";
import "./styles/style_for_big_screens.css";

function App() {
  return (
    <BrowserRouter>
      <TitleManager />
      <AnalyticsTracker />
      <CookieBanner />      {/* ← blocks site + shows banner until user decides */}

      <Routes>
        <Route element={<Base />}>
          <Route path="/" element={<Home />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/about" element={<About />} />
          <Route path="/careers" element={<Careers />} />
          <Route path="/faq" element={<Faqs />} />
          <Route path="/careers/job/:id" element={<JobDetail />} />
          <Route path="/careers/apply/:id" element={<ApplyJob />} />
          <Route path="/inspection-box/" element={<InspectionBox />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/products" element={<Products />} />
          <Route path="/products/:categorySlug" element={<ProductCategory />} />
          <Route path="/products/:categorySlug/:productSlug" element={<ProductDetail />} />
          <Route path="/explore" element={<ExploreComingSoon />} />
          <Route path="/team" element={<Team />} />
          <Route path="/insights" element={<BlogList />} />
          <Route path="/insights/:slug" element={<BlogDetails />} />
        </Route>

        {/* Analytics dashboard — no banner, no nav */}
        <Route path="/analytics" element={<AnalyticsDashboard />} />

        {/* Unknown URL → home instead of a blank page */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;