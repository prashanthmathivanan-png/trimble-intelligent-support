const normalize = (value) =>
  String(value || "")
    .trim()
    .toLowerCase();

export const mapSupportProductsToRows = (items = []) =>
  items.map((item, index) => {
    const productNameLabel = item.productNameLabel || item.productNameValue || "";
    const productNameValue = item.productNameValue || item.productNameLabel || "";
    const productFamilyLabel = item.productFamilyLabel || item.productFamilyValue || "";
    const productFamilyValue = item.productFamilyValue || item.productFamilyLabel || "";

    return {
      id: `${productFamilyValue}-${productNameValue}-${index}`,
      recordType: item.recordType || "",
      name: productNameLabel,
      productNameLabel,
      productNameValue,
      productFamilyLabel,
      productFamilyValue,
    };
  });

export const filterSupportProductRows = (rows = [], searchTerm = "") => {
  const term = normalize(searchTerm);
  if (!term) {
    return rows;
  }

  return rows.filter((row) => {
    const haystack = [
      row.name,
      row.productNameLabel,
      row.productNameValue,
      row.productFamilyLabel,
      row.productFamilyValue,
    ]
      .map(normalize)
      .join(" ");

    return haystack.includes(term);
  });
};

export const paginateRows = (rows = [], page = 1, pageSize = 12) => {
  const safePage = Math.max(1, page);
  const start = (safePage - 1) * pageSize;
  const end = start + pageSize;
  return rows.slice(start, end);
};
