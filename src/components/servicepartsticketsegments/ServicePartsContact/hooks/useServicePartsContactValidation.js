import { useEffect } from "react";
import { SECTION_KEY } from "../utils/servicePartsContactUtils";

/**
 * Syncs Service Parts Contact field validity and pushes section data to the
 * machine via UPDATE. Field UI disable is handled separately via field.disabled
 * in getContactFieldUpdates (not here).
 *
 * @param {Object} params
 * @param {Object} params.formValues
 * @param {boolean} params.shouldHighlight
 * @param {boolean} params.isDisabled
 * @param {boolean} params.shouldDisableContactFields
 * @param {Object} params.validationHelpers
 * @param {Function} params.send
 */
export const useServicePartsContactValidation = ({
  formValues,
  shouldHighlight,
  isDisabled,
  shouldDisableContactFields,
  validationHelpers,
  send,
}) => {
  const { fieldMessages, setFieldValid, setFieldInvalid, setFieldMessage, requiredFieldIds } =
    validationHelpers || {};

  useEffect(() => {
    const SEARCH_INPUT_FIELDS = ["distributionPartner", "contact"];

    const validations = [
      {
        field: "distributionPartner",
        condition:
          formValues.distributionPartner?.trim().length > 0 &&
          formValues.distributionPartnerAccountId?.trim().length > 0,
      },
      {
        field: "distributionPartnerInfo",
        condition: !!formValues.distributionPartnerInfo,
      },
      {
        field: "contact",
        condition:
          formValues.contact?.trim().length > 0 && formValues.contactInfo?.trim().length > 0,
      },
      {
        field: "contactInfo",
        condition: !!formValues.contactInfo,
      },
    ];

    validations.forEach(({ field, condition }) => {
      if (SEARCH_INPUT_FIELDS.includes(field)) {
        if (condition) {
          setFieldValid(field);
        } else {
          setFieldInvalid(field);
          if (
            requiredFieldIds.includes(field) &&
            !isDisabled &&
            shouldHighlight &&
            !formValues[field]?.trim()
          ) {
            setFieldMessage(field, "", "error");
          }
        }
        return;
      }

      setFieldMessage(field, "", null);
      if (condition) {
        setFieldMessage(
          field,
          fieldMessages[field]?.text || "",
          fieldMessages[field]?.text ? fieldMessages[field]?.type : null
        );
        setFieldValid(field);
      } else {
        if (requiredFieldIds.includes(field) && !isDisabled && shouldHighlight) {
          setFieldMessage(field, "", "error");
        }
        setFieldInvalid(field);
      }
    });

    send({
      type: "UPDATE",
      section: SECTION_KEY,
      data: formValues,
    });
  }, [formValues, shouldHighlight, shouldDisableContactFields]); // eslint-disable-line react-hooks/exhaustive-deps
};
