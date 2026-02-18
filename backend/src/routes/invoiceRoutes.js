const express = require('express');
const router = express.Router();
const {
  getAllInvoices,
  createInvoice,
  getInvoiceById,
  addPayment,
  archiveInvoice,
  restoreInvoice,
  getStats,
} = require('../controllers/invoiceController');

// Stats (must be before /:id to avoid conflict)
router.get('/stats', getStats);

// Invoice CRUD
router.get('/', getAllInvoices);
router.post('/', createInvoice);
router.get('/:id', getInvoiceById);

// Payments
router.post('/:id/payments', addPayment);

// Archive / Restore
router.post('/:id/archive', archiveInvoice);
router.post('/:id/restore', restoreInvoice);

module.exports = router;
