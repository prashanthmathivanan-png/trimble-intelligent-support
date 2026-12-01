import { useEffect, useState } from "react";
import TechnicianManagementService from "../../services/AccountManagementServices/technicianManagementService";
import {
  checkPermissions,
  getUserAccountId,
  getAccountDisplayName,
  getAccountLogoUrl,
} from "../../utils/PermissionUtils/perm-utils";

const COMPANY_FALLBACK_LABEL = "My company";

/**
 * Resolves the signed-in account display name and optional logo for dashboard scope UI.
 */
export const useAccountDisplay = () => {
  const [companyName, setCompanyName] = useState(COMPANY_FALLBACK_LABEL);
  const [companyLogoUrl, setCompanyLogoUrl] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const resolve = async () => {
      try {
        await checkPermissions();
        if (cancelled) return;

        const cachedName = getAccountDisplayName();
        const cachedLogo = getAccountLogoUrl();
        if (cachedName) {
          setCompanyName(cachedName);
        }
        if (cachedLogo) {
          setCompanyLogoUrl(cachedLogo);
        }

        const accountId = getUserAccountId();
        if (!accountId) return;

        const response = await TechnicianManagementService.getDistributorPartners({
          accountNumber: accountId,
        });
        if (cancelled || !response?.data?.length) return;

        const partner = response.data[0];
        if (partner?.name) {
          setCompanyName(partner.name);
        }
        const logo = partner?.logoUrl || partner?.logo || partner?.imageUrl;
        if (logo) {
          setCompanyLogoUrl(logo);
        }
      } catch {
        // Best-effort enrichment; fall back to defaults.
      }
    };

    resolve();

    return () => {
      cancelled = true;
    };
  }, []);

  return { companyName, companyLogoUrl, companyFallbackLabel: COMPANY_FALLBACK_LABEL };
};

export default useAccountDisplay;