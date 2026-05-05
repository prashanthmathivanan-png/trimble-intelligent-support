// This file contains services for interacting with customer data

/**
 * Fetch customer details by customer number
 * @param {string} customerNumber - Customer number to look up
 * @returns {Promise<Object>} - Customer details
 */
export const getCustomerDetails = async (customerNumber) => {
  // In a real implementation, this would make an API call
  // For now, we'll return mock data

  // Simulate API latency
  await new Promise((resolve) => setTimeout(resolve, 500));

  if (!customerNumber) {
    throw new Error("Customer number is required");
  }

  // Mock customer details based on customer number
  const customerDetailsMap = {
    691170: {
      customerName: "Acme Construction",
      customerType: "Commercial",
      address: "123 Main St, City, State, ZIP",
      contactName: "John Doe",
      contactEmail: "john.doe@acme.com",
      contactPhone: "555-123-4567",
    },
    2849259: {
      customerName: "BuildRight Inc",
      customerType: "Commercial",
      address: "456 Oak Dr, City, State, ZIP",
      contactName: "Jane Smith",
      contactEmail: "jane.smith@buildright.com",
      contactPhone: "555-987-6543",
    },
    258424: {
      customerName: "City Construction Department",
      customerType: "Government",
      address: "789 Gov Plaza, City, State, ZIP",
      contactName: "Robert Johnson",
      contactEmail: "robert.johnson@citygov.org",
      contactPhone: "555-456-7890",
    },
  };

  // If we have details for this customer, return them
  if (customerDetailsMap[customerNumber]) {
    return customerDetailsMap[customerNumber];
  }

  // Otherwise throw an error
  throw new Error(
    `Customer details not found for customer number: ${customerNumber}`,
  );
};

/**
 * Search for customer numbers based on search term
 * @param {string} searchTerm - Search term to filter customer numbers
 * @returns {Promise<Array>} - List of matching customer numbers
 */
export const getCustomerNumbers = async (searchTerm) => {
  // In a real implementation, this would make an API call
  // For now, we'll return mock data

  // Simulate API latency
  await new Promise((resolve) => setTimeout(resolve, 300));

  // Mock customer numbers
  const allCustomerNumbers = [
    { value: "691170", label: "691170 - Acme Construction" },
    { value: "2849259", label: "2849259 - BuildRight Inc" },
    { value: "258424", label: "258424 - City Construction Department" },
    { value: "2488529", label: "2488529 - Smith Contractors" },
    { value: "283592", label: "283592 - Metro Builders" },
    { value: "364737", label: "364737 - Elite Construction" },
  ];

  // If no search term, return all
  if (!searchTerm) {
    return allCustomerNumbers;
  }

  // Filter by search term (case insensitive)
  const lowerSearchTerm = searchTerm.toLowerCase();
  return allCustomerNumbers.filter(
    (item) =>
      item.value.toLowerCase().includes(lowerSearchTerm) ||
      item.label.toLowerCase().includes(lowerSearchTerm),
  );
};

/**
 * Search for MTP case reference numbers based on search term
 * @param {string} searchTerm - Search term to filter MTP case reference numbers
 * @returns {Promise<Array>} - List of matching MTP case reference numbers
 */
export const getMtpCaseNumbers = async (searchTerm) => {
  // In a real implementation, this would make an API call
  // For now, we'll return mock data

  // Simulate API latency
  await new Promise((resolve) => setTimeout(resolve, 300));

  // Mock MTP case numbers
  const allMtpCaseNumbers = [
    { value: "MTP-12345", label: "MTP-12345 - Acme Construction Project" },
    { value: "MTP-23456", label: "MTP-23456 - BuildRight Inc Project" },
    { value: "MTP-34567", label: "MTP-34567 - City Construction Project" },
    { value: "MTP-45678", label: "MTP-45678 - Smith Contractors Project" },
    { value: "MTP-56789", label: "MTP-56789 - Metro Builders Project" },
    { value: "MTP-67890", label: "MTP-67890 - Elite Construction Project" },
  ];

  // If no search term, return all
  if (!searchTerm) {
    return allMtpCaseNumbers;
  }

  // Filter by search term (case insensitive)
  const lowerSearchTerm = searchTerm.toLowerCase();
  return allMtpCaseNumbers.filter(
    (item) =>
      item.value.toLowerCase().includes(lowerSearchTerm) ||
      item.label.toLowerCase().includes(lowerSearchTerm),
  );
};
