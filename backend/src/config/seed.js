require('dotenv').config();
const mongoose = require('mongoose');
const Invoice = require('../models/Invoice');
const InvoiceLine = require('../models/InvoiceLine');
const Payment = require('../models/Payment');

const connectDB = require('./db');

const seedData = async () => {
  await connectDB();

  // Clear existing data
  await Invoice.deleteMany({});
  await InvoiceLine.deleteMany({});
  await Payment.deleteMany({});

  console.log('Cleared existing data...');

  const demoInvoices = [
    {
      invoiceNumber: 'INV-2024-001',
      customerName: 'Rajesh Kumar Sharma',
      issueDate: new Date('2024-01-10'),
      dueDate: new Date('2024-02-10'),
      lines: [
        { description: 'Website Redesign & Development', quantity: 1, unitPrice: 45000 },
        { description: 'UI/UX Consulting (12 hrs)', quantity: 12, unitPrice: 2500 },
        { description: 'Domain & Hosting Setup', quantity: 1, unitPrice: 5000 },
      ],
      payments: [{ amount: 25000, paymentDate: new Date('2024-01-20'), note: 'Advance via NEFT' }],
    },
    {
      invoiceNumber: 'INV-2024-002',
      customerName: 'Priya Mehta & Associates',
      issueDate: new Date('2024-01-18'),
      dueDate: new Date('2024-03-18'),
      lines: [
        { description: 'Mobile App Development – Phase 1', quantity: 1, unitPrice: 90000 },
        { description: 'Backend REST API Integration', quantity: 1, unitPrice: 30000 },
      ],
    },
    {
      invoiceNumber: 'INV-2024-003',
      customerName: 'TechStart Solutions Pvt. Ltd.',
      issueDate: new Date('2024-02-01'),
      dueDate: new Date('2024-02-28'),
      lines: [
        { description: 'Monthly Maintenance Retainer', quantity: 3, unitPrice: 15000 },
        { description: 'Bug Fixes & Hotfixes (6 hrs)', quantity: 6, unitPrice: 1800 },
      ],
      payments: [
        { amount: 45000, paymentDate: new Date('2024-02-05'), note: 'UPI – Razorpay' },
        { amount: 10800, paymentDate: new Date('2024-02-10'), note: 'Full settlement' },
      ],
    },
    {
      invoiceNumber: 'INV-2024-004',
      customerName: 'Ananya Digital Studio',
      issueDate: new Date('2024-02-10'),
      dueDate: new Date('2024-03-10'),
      lines: [
        { description: 'Brand Identity Package', quantity: 1, unitPrice: 28000 },
        { description: 'Social Media Graphics (10 posts)', quantity: 10, unitPrice: 800 },
        { description: 'Logo Animation', quantity: 1, unitPrice: 7500 },
      ],
    },
  ];

  for (const demo of demoInvoices) {
    const invoice = await Invoice.create({
      invoiceNumber: demo.invoiceNumber,
      customerName: demo.customerName,
      issueDate: demo.issueDate,
      dueDate: demo.dueDate,
    });

    let total = 0;
    for (const line of demo.lines) {
      const lineTotal = line.quantity * line.unitPrice;
      await InvoiceLine.create({
        invoiceId: invoice._id,
        description: line.description,
        quantity: line.quantity,
        unitPrice: line.unitPrice,
        lineTotal,
      });
      total += lineTotal;
    }

    let amountPaid = 0;
    if (demo.payments) {
      for (const pay of demo.payments) {
        await Payment.create({ invoiceId: invoice._id, ...pay });
        amountPaid += pay.amount;
      }
    }

    const balanceDue = Math.max(0, total - amountPaid);
    const status = balanceDue === 0 ? 'PAID' : 'DRAFT';

    await Invoice.findByIdAndUpdate(invoice._id, { total, amountPaid, balanceDue, status });

    console.log(`✓ Created invoice ${demo.invoiceNumber}`);
  }

  console.log('\n✅ Seed complete — 4 demo invoices created.');
  process.exit(0);
};

seedData().catch((err) => {
  console.error(err);
  process.exit(1);
});
