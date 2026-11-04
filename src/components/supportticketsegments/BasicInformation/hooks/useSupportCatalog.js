import { useEffect, useState } from "react";
import { CasesService } from "../../../../services/CaseManagementServices/casesService";

/**
 * One-shot fetch of the Support catalog used for Channel and Business Area.
 * Skip the request for case-data views — those fields are already populated
 * from the API response and do not need catalog lookup.
 *
 * @param {{ enabled?: boolean }} [options]
 * @returns {{ items: Array, isLoading: boolean, error: Error|null }}
 */
export const useSupportCatalog = ({ enabled = true } = {}) => {
  const [items, setItems] = useState([]);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!enabled) {
      setItems([]);
      setIsLoading(false);
      setError(null);
      return;
    }

    let isCancelled = false;

    const loadCatalog = async () => {
      try {
        const response = await CasesService.getSupportCatalog();
        if (isCancelled) {
          return;
        }
        setItems(response?.items || []);
        setError(null);
      } catch (err) {
        if (isCancelled) {
          return;
        }
        setItems([]);
        setError(err);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    loadCatalog();

    return () => {
      isCancelled = true;
    };
  }, [enabled]);

  return { items, isLoading, error };
};
