/**
 * Format a number as currency
 * @param {number|string} amount - The amount to format
 * @param {string} currencySymbol - The currency symbol (default: 'Rs')
 * @returns {string} Formatted currency string
 */
export const formatCurrency = (amount, currencySymbol = 'Rs') => {
    const num = parseFloat(amount);
    if (isNaN(num)) return `${currencySymbol} 0.00`;
    return `${currencySymbol} ${num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/**
 * Format a quantity as a whole number
 * @param {number|string} quantity - The quantity to format
 * @returns {number} Whole number quantity
 */
export const formatQuantity = (quantity) => {
    const num = parseFloat(quantity);
    if (isNaN(num)) return 0;
    return Math.round(num); // Or Math.floor/ceil depending on preference, but usually round for display
};
