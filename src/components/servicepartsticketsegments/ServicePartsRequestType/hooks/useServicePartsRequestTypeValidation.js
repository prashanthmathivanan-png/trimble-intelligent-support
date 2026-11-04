import { useEffect } from "react";

/**
 * Syncs Service Parts Request Type field validity and pushes section data to
 * the machine via UPDATE.
 *
 * Deps stay narrow: including requiredFieldIds/send helpers re-fires when the
 * matrix rebuilds fields after UPDATE and causes a maximum update depth loop.
 *
 * @param {Object} params
 * @param {Object} params.formValues
 * @param {boolean} params.shouldHighlight
 * @param {boolean} params.isDisabled
 * @param {Object} params.validationHelpers
 * @param {Function} params.send
 * @param {string} params.sectionKey
 */
export const useServicePartsRequestTypeValidation = ({
  formValues,
  shouldHighlight,
  isDisabled,
  validationHelpers,
  send,
  sectionKey,
}) => {
  const { setFieldValid, setFieldInvalid, setFieldMessage, requiredFieldIds } =
    validationHelpers || {};

  useEffect(() => {
    const validations = [{ field: "reason", condition: formValues.reason?.trim().length > 0 }];

    validations.forEach(({ field, condition }) => {
      if (condition) {
        setFieldValid(field);
      } else {
        setFieldInvalid(field);
        if (requiredFieldIds.includes(field) && !isDisabled && shouldHighlight) {
          setFieldMessage(field, "", "error");
        }
      }
    });

    send({
      type: "UPDATE",
      section: sectionKey,
      data: formValues,
    });
  }, [formValues, shouldHighlight, isDisabled]); // eslint-disable-line react-hooks/exhaustive-deps
};
