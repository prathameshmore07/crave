export const formatPrice = (price) => {
  if (price === null || price === undefined || isNaN(Number(price))) {
    return 'Rs 0';
  }
  const roundedPrice = Math.round(Number(price));
  const formatted = new Intl.NumberFormat('en-IN').format(roundedPrice);
  return `Rs ${formatted}`;
};
