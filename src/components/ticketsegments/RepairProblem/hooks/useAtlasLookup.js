import { useEffect, useRef, useState } from "react";
import { getAtlasCases } from "../../../../services/ProductManagementServices/atlasService";

export const useAtlasLookup = ({
  enabled,
  isDisabled,
  serialNumber,
  partNumber,
  caseType = "",
}) => {
  const [atlasCaseItems, setAtlasCaseItems] = useState([]);
  const [atlasCaseLoading, setAtlasCaseLoading] = useState(false);
  const atlasLookupKeyRef = useRef("");
  useEffect(() => {
    if (!enabled || isDisabled) {
      setAtlasCaseLoading(false);
      return;
    }

    const trimmedSerialNumber = String(serialNumber || "").trim();
    const trimmedPartNumber = String(partNumber || "").trim();
    const lookupKey = `${trimmedSerialNumber}|${trimmedPartNumber}|${caseType}`;

    if (!trimmedSerialNumber || !trimmedPartNumber) {
      setAtlasCaseItems([]);
      atlasLookupKeyRef.current = "";
      setAtlasCaseLoading(false);
      return;
    }

    if (lookupKey === atlasLookupKeyRef.current) {
      return;
    }

    atlasLookupKeyRef.current = lookupKey;
    let isCancelled = false;

    const fetchAtlasCaseOptions = async () => {
      const today = new Date();
      const oneYearAgo = new Date(today);
      oneYearAgo.setFullYear(today.getFullYear() - 1);
      const dateFrom = oneYearAgo.toISOString().split("T")[0];
      const dateTo = today.toISOString().split("T")[0];

      try {
        setAtlasCaseLoading(true);
        const atlasResponse = await getAtlasCases(
          trimmedSerialNumber,
          trimmedPartNumber,
          dateFrom,
          dateTo,
          "",
          80,
          1,
          caseType
        );

        if (isCancelled) return;

        if (atlasResponse?.data?.length > 0) {
          const options = atlasResponse.data.map((item) => ({
            value: item.atlasCaseNumber,
            label: item.atlasCaseNumber,
            visibleInMenu: true,
            focused: false,
            disabled: false,
            checkbox: false,
          }));
          setAtlasCaseItems(options);
        } else {
          setAtlasCaseItems([]);
        }
      } catch {
        if (isCancelled) return;
        setAtlasCaseItems([]);
      } finally {
        if (!isCancelled) {
          setAtlasCaseLoading(false);
        }
      }
    };

    fetchAtlasCaseOptions();

    return () => {
      isCancelled = true;
      setAtlasCaseLoading(false);
    };
  }, [enabled, isDisabled, serialNumber, partNumber, caseType]);

  return {
    atlasCaseItems,
    atlasCaseLoading,
  };
};
