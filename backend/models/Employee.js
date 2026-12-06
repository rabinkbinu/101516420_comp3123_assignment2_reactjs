const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema(
  {
    first_name: { type: String, required: true, trim: true, maxlength: 50 },
    last_name: { type: String, required: true, trim: true, maxlength: 50 },
    email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
    position: { type: String, required: true, trim: true, maxlength: 100 },
    salary: { type: Number, required: true, min: [0.01, 'Salary must be positive'] },
    date_of_joining: { type: Date, required: true },
    department: { type: String, required: true, trim: true, maxlength: 100 },
    // Public path of the stored image, e.g. "/uploads/2f1c...e9.png". Image bytes are NOT stored in MongoDB.
    profile_picture: { type: String, default: null },
    // Owner of this employee record. Always set from the verified JWT, never from the request body.
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: {
      transform(doc, ret) {
        ret.employee_id = ret._id.toString();
        delete ret.__v;
        delete ret.user;
        return ret;
      },
    },
  },
);

// An employee email is unique per owner (two different users may each have
// an employee with the same email, but one user cannot add it twice).
employeeSchema.index({ user: 1, email: 1 }, { unique: true });

module.exports = mongoose.model('Employee', employeeSchema);
