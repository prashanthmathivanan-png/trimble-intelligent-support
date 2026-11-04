import { contactLookupFields } from "../../../ticketsegments/shared/contactLookup/contactLookupFields";

/**
 * Service Parts Contact grid fields.
 * Starts from the shared contact lookup fields so DP/Contact behavior stays
 * consistent; extend this array when Service Parts needs extra contact fields.
 */
export const servicePartsContactGridFields = [...contactLookupFields("contact")];
