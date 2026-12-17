import 'bootstrap/dist/css/bootstrap.min.css'
import 'bootstrap/dist/js/bootstrap.bundle.min.js'

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import AOS from 'aos';
import 'aos/dist/aos.css';

import "./styles/mobile.css";
import 'owl.carousel/dist/assets/owl.carousel.min.css';
import 'owl.carousel/dist/assets/owl.theme.default.min.css';

import "./index.css";


import '@fortawesome/fontawesome-free/css/all.min.css';



AOS.init()

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
