export function getItemFromLocalStorage(key) {
  return localStorage.getItem(key);
}

export function setItemInLocalStorage(key, value) {
  localStorage.setItem(key, value);
}

export function updateItemInLocalStorage(key, value) {
  const existingData = localStorage.getItem(key);

  if (!existingData) {
    localStorage.setItem(key, JSON.stringify(value));
    return;
  }

  try {
    const parsedExisting = JSON.parse(existingData);

    // Create a map for faster lookups of existing items
    const existingMap = new Map();
    parsedExisting.forEach((item) => {
      const itemKey = JSON.stringify(item);
      existingMap.set(itemKey, true);
    });

    const updatedList = [...parsedExisting];
    value.forEach((item) => {
      const itemKey = JSON.stringify(item);
      if (!existingMap.has(itemKey)) {
        updatedList.push(item);
      }
    });

    localStorage.setItem(key, JSON.stringify(updatedList));
  } catch (error) {
    // If parsing fails, just set the new value
    localStorage.setItem(key, JSON.stringify(value));
  }
}

export function getListFromLocalStorage(key) {
  const data = localStorage.getItem(key);

  if (!data) {
    return [];
  }

  try {
    return JSON.parse(data);
  } catch (error) {
    console.error("Error parsing data from localStorage:", error);
    return [];
  }
}

export function removeItemFromLocalStorage(key) {
  localStorage.removeItem(key);
}

export function removeAllItemsFromLocalStorage() {
  localStorage.clear();
}
