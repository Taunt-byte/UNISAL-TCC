"use client";

import Dashboard from "../components/DashBoard";
import Pagina from "../components/Pagina";

export default function EstoquePage() {
  return (
    <Pagina protegido>
      <Dashboard />
    </Pagina>
  );
}
