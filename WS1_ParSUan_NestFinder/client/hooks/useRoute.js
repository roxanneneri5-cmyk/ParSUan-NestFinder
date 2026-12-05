import { useEffect, useState } from "react";
import { routeFromHash } from "../router.js";

export default function useRoute() {
  const [route, setRoute] = useState(() => routeFromHash(window.location.hash));

  useEffect(() => {
    function updateRoute() {
      setRoute(routeFromHash(window.location.hash));
    }

    window.addEventListener("hashchange", updateRoute);
    return () => window.removeEventListener("hashchange", updateRoute);
  }, []);

  return route;
}
