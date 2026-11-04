/**
 * RMA Misshipment Problem Type identifiers.
 *
 * The product-management API returns `{ code, displayName }`. Conditions match
 * the selected value against these aliases (code or display name, case-insensitive).
 * The first alias is the live API `code`.
 */

const normalizeProblemTypeValue = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, " ")
    .replace(/[^\w\s/#]/g, "")
    .replace(/\s+/g, " ");

export const PROBLEM_TYPES = {
  DAMAGED_SHIPMENT: {
    key: "DAMAGED_SHIPMENT",
    aliases: ["Damaged Shipment", "DamagedShipment"],
  },
  DELIVERY_TO_WRONG_ADDRESS: {
    key: "DELIVERY_TO_WRONG_ADDRESS",
    aliases: ["Delivery to wrong address", "Delivery to Wrong Address", "DeliveryToWrongAddress"],
  },
  DELIVERED_TO_WRONG_CUSTOMER: {
    key: "DELIVERED_TO_WRONG_CUSTOMER",
    aliases: [
      "Delivered to wrong customer / address",
      "Delivered to wrong customer",
      "Delivered to Wrong Customer",
      "Delived to wrong customer",
      "DeliveredToWrongCustomer",
    ],
  },
  DUPLICATE_SHIPMENT: {
    key: "DUPLICATE_SHIPMENT",
    aliases: ["Duplicate shipment", "Duplicate Shipment", "DuplicateShipment"],
  },
  WRONG_PART: {
    key: "WRONG_PART",
    aliases: [
      'Misshipment "wrong part#"',
      "Mis-Shipment wrong part #",
      "Mis-Shipment Wrong Part #",
      "MisShipmentWrongPart",
      "Wrong Part #",
    ],
  },
  OVERSHIPMENT: {
    key: "OVERSHIPMENT",
    aliases: ["Overshipment"],
  },
  SHIPPED_EARLY: {
    key: "SHIPPED_EARLY",
    aliases: ["Shipped early", "Shipped Early", "ShippedEarly"],
  },
  USED_PART: {
    key: "USED_PART",
    aliases: ["Used Part (was shipped to customer)", "Used Part", "UsedPart"],
  },
  PREVIOUS_REVISION_PART: {
    key: "PREVIOUS_REVISION_PART",
    aliases: [
      "Previous Revision Part (was shipped to customer)",
      "Previous Revision Part",
      "PreviousRevisionPart",
    ],
  },
  SHORT_SHIPPED: {
    key: "SHORT_SHIPPED",
    aliases: [
      "Short Shipped / Missing parts ordered",
      "Short Shipped / missing parts ordered",
      "ShortShipped",
    ],
  },
  MISSING_KIT_COMPONENT: {
    key: "MISSING_KIT_COMPONENT",
    aliases: ["Missing kit component", "Missing Kit Component", "MissingKitComponent"],
  },
  WRONG_SERIAL_NUMBER: {
    key: "WRONG_SERIAL_NUMBER",
    aliases: [
      'Misshipment "Wrong Serial#"',
      "Mis-Shipment wrong serial number",
      "Mis-Shipment Wrong Serial Number",
      "MisShipmentWrongSerialNumber",
    ],
  },
};

export const QUANTITY_REQUIRED_PROBLEM_TYPES = [
  PROBLEM_TYPES.DUPLICATE_SHIPMENT,
  PROBLEM_TYPES.OVERSHIPMENT,
  PROBLEM_TYPES.USED_PART,
  PROBLEM_TYPES.SHORT_SHIPPED,
  PROBLEM_TYPES.MISSING_KIT_COMPONENT,
];

export const QUANTITY_OPTIONAL_PROBLEM_TYPES = [
  PROBLEM_TYPES.DAMAGED_SHIPMENT,
  PROBLEM_TYPES.DELIVERY_TO_WRONG_ADDRESS,
  PROBLEM_TYPES.DELIVERED_TO_WRONG_CUSTOMER,
  PROBLEM_TYPES.WRONG_PART,
  PROBLEM_TYPES.SHIPPED_EARLY,
  PROBLEM_TYPES.PREVIOUS_REVISION_PART,
];

export const matchesProblemType = (value, problemType) => {
  if (!value || !problemType?.aliases) return false;
  const normalizedValue = normalizeProblemTypeValue(value);
  return problemType.aliases.some((alias) => normalizeProblemTypeValue(alias) === normalizedValue);
};

export const matchesAnyProblemType = (value, problemTypes = []) =>
  problemTypes.some((problemType) => matchesProblemType(value, problemType));

export const getSerializationType = (isSerialized) =>
  isSerialized ? "serialized" : "nonSerialized";
