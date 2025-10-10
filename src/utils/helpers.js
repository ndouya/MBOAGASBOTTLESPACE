const generateOrderNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `ORD-${timestamp}-${random}`;
};

const calculateOrderTotal = (items) => {
  return items.reduce((total, item) => total + (item.price * item.quantity), 0);
};

const formatCurrency = (amount) => {
  return `${amount.toLocaleString('fr-FR')} FCFA`;
};

const generateToken = (length = 6) => {
  return Math.random().toString(36).substring(2, 2 + length).toUpperCase();
};

module.exports = {
  generateOrderNumber,
  calculateOrderTotal,
  formatCurrency,
  generateToken,
};
