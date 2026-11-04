import { useEffect } from "react";
import { FIELDS_WITH_SERIAL_NUMBER_VALIDATION } from "../../../../domain/SupportTicket/businessRules";

/**
 * Hydrates Problem from a saved draft once the previous section has loaded.
 *
 * @param {Object} params
 * @param {boolean} params.isDraft
 * @param {Object|null} params.draftData
 * @param {Object} params.draftLoadingStatus
 * @param {(section: string) => void} params.markSectionAsLoaded
 * @param {Function} params.setFormValues
 * @param {Function} params.setDisabledFields
 * @param {(serialNumber: string, partNumber: string) => Promise<void>} params.handleDraftSerialNumberBlur
 */
export const useProblemDraftLoader = ({
  isDraft,
  draftData,
  draftLoadingStatus,
  markSectionAsLoaded,
  setFormValues,
  setDisabledFields,
  handleDraftSerialNumberBlur,
  handleDraftSerialFieldBlur,
}) => {
  useEffect(() => {
    let cancelled = false;

    const hydrateProblemDraft = async () => {
      if (
        !isDraft ||
        !draftData ||
        draftLoadingStatus?.done ||
        draftLoadingStatus?.problem ||
        !draftLoadingStatus?.basicInformation
      ) {
        return;
      }

      const {
        subject,
        description,
        isLicensingIssue,
        attachments,
        serialNumber,
        partNumber,
        productName,
        productNameLabel,
        productNameValue,
        productFamilyLabel,
        productFamilyValue,
        serialNumberOfTheGNSSReceiver,
        gnssReceiverFirmwareVersion,
        serialNumberOfTheTotalStation,
        totalStationFirmwareVersion,
        serialNumberOfTheDataCollector,
        siteworksVersionNumber,
        tidOrLicensedSerialNumber,
        tbcVersionNumber,
        trimbleSerialNumbersForAllAffectedDevices,
        sourceOfDesignOrProjectData,
        worksManagerAccountName,
        shortOrganizationName,
        projectName,
        machineManufacturer,
        machineModel,
        machineCondition,
        machineFactoryFitLevel,
        machineSerialNumber,
        machineType,
        baseRoverSetup,
      } = draftData;

      setFormValues((prev) => ({
        ...prev,
        subject: subject || "",
        description: description || "",
        isLicensingIssue: isLicensingIssue || "no",
        files: attachments || [],
        serialNumber: serialNumber || "",
        productName: productNameLabel || productName || "",
        productNameLabel: productNameLabel || productName || "",
        productNameValue: productNameValue || "",
        productFamilyLabel: productFamilyLabel || "",
        productFamilyValue: productFamilyValue || "",
        serialNumberOfTheGNSSReceiver: serialNumberOfTheGNSSReceiver || "",
        gnssReceiverFirmwareVersion: gnssReceiverFirmwareVersion || "",
        serialNumberOfTheTotalStation: serialNumberOfTheTotalStation || "",
        totalStationFirmwareVersion: totalStationFirmwareVersion || "",
        serialNumberOfTheDataCollector: serialNumberOfTheDataCollector || "",
        siteworksVersionNumber: siteworksVersionNumber || "",
        tidOrLicensedSerialNumber: tidOrLicensedSerialNumber || "",
        tbcVersionNumber: tbcVersionNumber || "",
        trimbleSerialNumbersForAllAffectedDevices: trimbleSerialNumbersForAllAffectedDevices || [],
        sourceOfDesignOrProjectData: sourceOfDesignOrProjectData || "",
        worksManagerAccountName: worksManagerAccountName || "",
        shortOrganizationName: shortOrganizationName || "",
        projectName: projectName || "",
        machineManufacturer: machineManufacturer || "",
        machineModel: machineModel || "",
        machineCondition: machineCondition || "",
        machineFactoryFitLevel: machineFactoryFitLevel || "",
        machineSerialNumber: machineSerialNumber || "",
        machineType: machineType || "",
        baseRoverSetup: baseRoverSetup || "",
      }));

      if (typeof handleDraftSerialNumberBlur === "function") {
        await handleDraftSerialNumberBlur(serialNumber, partNumber);
      }
      if (typeof handleDraftSerialFieldBlur === "function") {
        const fieldsToValidate = FIELDS_WITH_SERIAL_NUMBER_VALIDATION.filter(
          (field) => draftData[field]
        );
        if (fieldsToValidate.length > 0) {
          try {
            await Promise.all(
              fieldsToValidate.map((field) => handleDraftSerialFieldBlur(field, draftData[field]))
            );
          } catch {
            // Field-level errors are already surfaced; do not block draft hydration.
          }
        }
      }
      if (cancelled) {
        return;
      }

      setDisabledFields((prev) => ({ ...prev, partNumber: !serialNumber }));
      markSectionAsLoaded("problem");
    };

    hydrateProblemDraft();

    return () => {
      cancelled = true;
    };
  }, [
    isDraft,
    draftData,
    draftLoadingStatus?.done,
    draftLoadingStatus?.problem,
    draftLoadingStatus?.basicInformation,
  ]);
};
