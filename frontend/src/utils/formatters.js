// Format number as Indian Rupees
export const formatRupees = (amount) => {
  const num = parseFloat(amount) || 0;
  return (
    '₹' +
    num.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  );
};

// Format date to readable Indian format (15 Jan 2024)
export const formatDate = (dateStr) => {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

// Today as YYYY-MM-DD for date inputs
export const todayISO = () => new Date().toISOString().split('T')[0];

// Generate a new invoice number suggestion
export const generateInvoiceNumber = () => {
  const year = new Date().getFullYear();
  const rand = Math.floor(Math.random() * 900) + 100;
  return `INV-${year}-${rand}`;
};
