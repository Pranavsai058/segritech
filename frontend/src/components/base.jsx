import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import AOS from "aos";
import "aos/dist/aos.css";
import Navigation from "../components/navigation";
import Footer from "../components/footer";
import '../styles/style.css';
import "../styles/base.css";

const Base = () => {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    AOS.init({ duration: 800 });

    const handleLoad = () => {
      setTimeout(() => {
        setLoading(false);
        document.body.classList.add("loaded");
      }, 350);
    };

    window.addEventListener("load", handleLoad);

    handleLoad();

    return () => {
      window.removeEventListener("load", handleLoad);
    };
  }, []);

  return (
    <>
      <Navigation />

      {loading && (
        <div className="loader-mask">
          <div className="loader">
            <div></div>
            <div></div>
          </div>
        </div>
      )}

      <main>
        <Outlet />
      </main>

      <Footer />
    </>
  );
};

export default Base;
