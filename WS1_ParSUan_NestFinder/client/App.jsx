import { useEffect, useRef, useState } from "react";
import useRoute from "./hooks/useRoute.js";
import PropertiesPage from "./pages/PropertiesPage.jsx";
import PropertyDetailPage from "./pages/PropertyDetailPage.jsx";
import PropertyFormPage from "./pages/PropertyFormPage.jsx";
import NotFound from "./components/NotFound.jsx";
import { listPath } from "./router.js";

// App: the page frame (header + main) and the choice of which page to show.
export default function App() {
  const route = useRoute();
  const [flash, setFlash] = useState(""); // success message to show on the list after add / edit / delete
  const firstRender = useRef(true);

  // The message belongs to the list page. Leaving the list clears it.
  useEffect(() => {
    if (route.name !== "list") setFlash("");
  }, [route.name]);

  // When the page changes, move the keyboard focus to the top of the content (not on the first load).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    const main = document.getElementById("main");
    if (main) main.focus();
  }, [route.name, route.id]);

  // A normal "#main" link would change the address and confuse the router, so focus the content directly.
  function skipToContent(event) {
    event.preventDefault();
    const main = document.getElementById("main");
    if (main) main.focus();
  }

  let page;
  switch (route.name) {
    case "list":
      page = <PropertiesPage flash={flash} onDismissFlash={() => setFlash("")} />;
      break;
    case "add":
      page = <PropertyFormPage key="add" onSaved={setFlash} />;
      break;
    case "detail":
      page = <PropertyDetailPage key={route.id} id={route.id} onDeleted={setFlash} />;
      break;
    case "edit":
      page = <PropertyFormPage key={"edit-" + route.id} id={route.id} onSaved={setFlash} />;
      break;
    default:
      page = <NotFound />;
  }

  return (
    <>
      <a className="skip-link" href="#main" onClick={skipToContent}>
        Skip to main content
      </a>
      <header className="site-header">
        <div className="container">
          <a className="brand" href={listPath}>
            ParSUan NestFinder
          </a>
        </div>
      </header>
      <main id="main" className="container" tabIndex={-1}>
        {page}
      </main>
    </>
  );
}
