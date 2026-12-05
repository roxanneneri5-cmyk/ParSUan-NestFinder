import { useCallback, useEffect, useState } from "react";
import { getCampuses, getOwners } from "../api.js";

const EMPTY_LOOKUPS = { owners: [], campuses: [], loading: true, error: "" };

export default function useLookups() {
  const [lookups, setLookups] = useState(EMPTY_LOOKUPS);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLookups((current) => ({ ...current, loading: true, error: "" }));

    Promise.allSettled([getOwners(), getCampuses()]).then(([ownersResult, campusesResult]) => {
      if (!active) return;

      const owners = ownersResult.status === "fulfilled" ? ownersResult.value : [];
      const campuses = campusesResult.status === "fulfilled" ? campusesResult.value : [];
      const errors = [ownersResult, campusesResult]
        .filter((result) => result.status === "rejected")
        .map((result) => (result.reason instanceof Error ? result.reason.message : "Could not load lookup data"));

      setLookups({ owners, campuses, loading: false, error: errors.join(" ") });
    });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);
  return { ...lookups, reload };
}
