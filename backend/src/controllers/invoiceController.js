const mockDB = require('../services/mockDB');
const Invoice = mockDB.Invoice;
const InvoiceLine = mockDB.InvoiceLine;
const Payment = mockDB.Payment;

// Helper to recalculate invoice totals from DB
const recalculateInvoice = async (invoiceId) => {
  const lines = await InvoiceLine.find({ invoiceId });
  const payments = await Payment.find({ invoiceId });

  const total = lines.reduce((sum, line) => sum + line.lineTotal, 0);
  const amountPaid = payments.reduce((sum, p) => sum + p.amount, 0);
  const balanceDue = Math.max(0, total - amountPaid);
  const status = balanceDue === 0 && total > 0 ? 'PAID' : 'PENDING';

  const updated = await Invoice.findByIdAndUpdate(
    invoiceId,
    { total, amountPaid, balanceDue, status },
    { new: true }
  );
  return updated;
};

// @desc    Get all invoices
// @route   GET /api/invoices
const getAllInvoices = async (req, res) => {
  try {
    const { archived } = req.query;
    const filter = archived === 'true' ? { isArchived: true } : { isArchived: false };
    const invoices = await Invoice.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, data: invoices });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create a new invoice with line items
// @route   POST /api/invoices
const createInvoice = async (req, res) => {
  try {
    const { invoiceNumber, customerName, issueDate, dueDate, lineItems, status } = req.body;

    if (!invoiceNumber || !customerName || !issueDate || !dueDate) {
      return res.status(400).json({ success: false, message: 'All invoice fields are required.' });
    }

    if (!lineItems || lineItems.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one line item is required.' });
    }

    // Validate line items
    for (const item of lineItems) {
      if (!item.description || item.quantity <= 0 || item.unitPrice < 0) {
        return res.status(400).json({ success: false, message: 'Each line item needs a valid description, quantity, and unit price.' });
      }
    }

    // Create invoice first
    const invoice = await Invoice.create({
      invoiceNumber,
      customerName,
      issueDate,
      dueDate,
      status: status || 'PENDING',
      isArchived: false,
      amountPaid: 0,
      total: 0,
      balanceDue: 0,
    });

    // Create line items
    const createdLines = await Promise.all(
      lineItems.map((item) =>
        InvoiceLine.create({
          invoiceId: invoice._id,
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: item.quantity * item.unitPrice,
        })
      )
    );

    // If status is PAID, create full payment
    if (status === 'PAID') {
      const totalAmount = createdLines.reduce((sum, line) => sum + line.lineTotal, 0);
      if (totalAmount > 0) {
        await Payment.create({
          invoiceId: invoice._id,
          amount: totalAmount,
          paymentDate: issueDate, // Assume payment date is same as issue date for immediate payment
          note: 'Initial payment for Invoice',
        });
      }
    }

    // Recalculate totals
    const updatedInvoice = await recalculateInvoice(invoice._id);

    res.status(201).json({
      success: true,
      message: 'Invoice created successfully.',
      data: { ...updatedInvoice.toObject(), lineItems: createdLines },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Invoice number already exists.' });
    }
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get single invoice with line items and payments
// @route   GET /api/invoices/:id
const getInvoiceById = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found.' });
    }

    const lineItems = await InvoiceLine.find({ invoiceId: invoice._id }).sort({ createdAt: 1 });
    const payments = await Payment.find({ invoiceId: invoice._id }).sort({ paymentDate: -1 });

    res.json({
      success: true,
      data: {
        ...invoice.toObject(),
        lineItems,
        payments,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Add payment to invoice
// @route   POST /api/invoices/:id/payments
const addPayment = async (req, res) => {
  try {
    const invoice = await Invoice.findById(req.params.id);

    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found.' });
    }

    if (invoice.isArchived) {
      return res.status(400).json({ success: false, message: 'Cannot add payment to an archived invoice.' });
    }

    if (invoice.status === 'PAID') {
      return res.status(400).json({ success: false, message: 'This invoice is already fully paid.' });
    }

    const { amount, paymentDate, note } = req.body;

    if (!amount || isNaN(amount) || Number(amount) <= 0) {
      return res.status(400).json({ success: false, message: 'Payment amount must be greater than zero.' });
    }

    if (Number(amount) > invoice.balanceDue) {
      return res.status(400).json({
        success: false,
        message: `Payment of ₹${amount} exceeds balance due of ₹${invoice.balanceDue.toFixed(2)}. Overpayment is not allowed.`,
      });
    }

    if (!paymentDate) {
      return res.status(400).json({ success: false, message: 'Payment date is required.' });
    }

    await Payment.create({
      invoiceId: invoice._id,
      amount: Number(amount),
      paymentDate,
      note: note || '',
    });

    const updatedInvoice = await recalculateInvoice(invoice._id);
    const lineItems = await InvoiceLine.find({ invoiceId: invoice._id });
    const payments = await Payment.find({ invoiceId: invoice._id }).sort({ paymentDate: -1 });

    res.status(201).json({
      success: true,
      message: 'Payment recorded successfully.',
      data: { ...updatedInvoice.toObject(), lineItems, payments },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Archive an invoice
// @route   POST /api/invoices/:id/archive
const archiveInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      { isArchived: true },
      { new: true }
    );

    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found.' });
    }

    res.json({ success: true, message: 'Invoice archived.', data: invoice });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Restore an archived invoice
// @route   POST /api/invoices/:id/restore
const restoreInvoice = async (req, res) => {
  try {
    const invoice = await Invoice.findByIdAndUpdate(
      req.params.id,
      { isArchived: false },
      { new: true }
    );

    if (!invoice) {
      return res.status(404).json({ success: false, message: 'Invoice not found.' });
    }

    res.json({ success: true, message: 'Invoice restored.', data: invoice });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get dashboard stats
// @route   GET /api/invoices/stats
const getStats = async (req, res) => {
  try {
    const all = await Invoice.find({ isArchived: false });
    const total = all.length;
    const paid = all.filter((i) => i.status === 'PAID').length;
    const draft = all.filter((i) => i.status === 'DRAFT').length;
    const totalBalance = all.reduce((sum, i) => sum + (i.balanceDue || 0), 0);
    const totalRevenue = all.reduce((sum, i) => sum + (i.amountPaid || 0), 0);

    res.json({
      success: true,
      data: { total, paid, draft, totalBalance, totalRevenue },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getAllInvoices,
  createInvoice,
  getInvoiceById,
  addPayment,
  archiveInvoice,
  restoreInvoice,
  getStats,
};
