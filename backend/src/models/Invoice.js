const mongoose = require('mongoose');

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      required: [true, 'Invoice number is required'],
      unique: true,
      trim: true,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    issueDate: {
      type: Date,
      required: [true, 'Issue date is required'],
    },
    dueDate: {
      type: Date,
      required: [true, 'Due date is required'],
    },
    status: {
      type: String,
      enum: ['DRAFT', 'PENDING', 'PAID'],
      default: 'PENDING',
    },
    total: {
      type: Number,
      default: 0,
      min: 0,
    },
    amountPaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    balanceDue: {
      type: Number,
      default: 0,
      min: 0,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// Auto-compute balanceDue before saving
invoiceSchema.pre('save', function (next) {
  this.balanceDue = Math.max(0, this.total - this.amountPaid);
  if (this.balanceDue === 0 && this.total > 0) {
    this.status = 'PAID';
  }
  next();
});

module.exports = mongoose.model('Invoice', invoiceSchema);
