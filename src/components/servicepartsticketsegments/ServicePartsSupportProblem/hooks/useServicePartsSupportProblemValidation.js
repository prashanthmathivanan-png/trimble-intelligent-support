import { useEffect } from "react";

/**
 * Syncs Service Parts Support Problem field validity and pushes section data
 * to the machine via UPDATE.
 *
 * orderReferenceType / orderReferenceNumber requiredness comes from the
 * condition matrix (Order-Status reasons only) via requiredFieldIds — no
 * separate isOrderStatusReason branch needed in the validations list.
 *
 * Deps stay narrow: including requiredFieldIds/send helpers re-fires when the
 * matrix rebuilds fields after UPDATE and causes a maximum update depth loop.
 *
 * @param {Object} params
 * @param {Object} params.formValues
 * @param {boolean} params.shouldHighlight
 * @param {boolean} params.isDisabled
 * @param {boolean} params.isOrderStatusReason
 * @param {Object} params.validationHelpers
 * @param {Function} params.send
 * @param {string} params.sectionKey
 */
export const useServicePartsSupportProblemValidation = ({
  formValues,
  shouldHighlight,
  isDisabled,
  isOrderStatusReason,
  validationHelpers,
  send,
  sectionKey,
}) => {
  const { setFieldValid, setFieldInvalid, setFieldMessage, fieldMessages, requiredFieldIds } =
    validationHelpers || {};

  useEffect(() => {
    const validations = [
      {
        field: "orderReferenceNumber",
        condition: Boolean(formValues.orderReferenceNumber?.trim()),
      },
      {
        field: "orderReferenceType",
        condition: Boolean(formValues.orderReferenceType),
      },
      {
        field: "subject",
        condition: formValues.subject?.trim().length > 0,
      },
      {
        field: "description",
        condition: formValues.description?.trim().length > 0,
      },
    ];

    validations.forEach(({ field, condition }) => {
      const handlerMessage = fieldMessages?.[field];
      const hasHandlerError = handlerMessage?.type === "error" && Boolean(handlerMessage?.text);

      if (condition && !hasHandlerError) {
        setFieldValid(field);
        return;
      }

      setFieldInvalid(field);
      if (!hasHandlerError && requiredFieldIds.includes(field) && !isDisabled && shouldHighlight) {
        setFieldMessage(field, "", "error");
      }
    });

    send({
      type: "UPDATE",
      section: sectionKey,
      data: formValues,
    });
  }, [formValues, shouldHighlight, isDisabled, isOrderStatusReason]); // eslint-disable-line react-hooks/exhaustive-deps
};
