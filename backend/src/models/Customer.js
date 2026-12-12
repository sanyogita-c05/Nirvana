import mongoose from "mongoose";

const specialOccasionSchema = new mongoose.Schema(
    {
        type: {
            type: String,
            enum: ["Birthday", "Anniversary", "Other"],
            required: true,
            default: "Other",
        },

        name: {
            type: String,
            required: [true, "Occasion name is required"],
            trim: true,
            maxlength: 50,
        },

        date: {
            type: Date,
            required: [true, "Occasion date is required"],
        },
    },
    {
        _id: false,
    }
);

const customerSchema = new mongoose.Schema(
    {
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },

        name: {
            type: String,
            required: [true, "Customer name is required"],
            trim: true,
            minlength: 2,
            maxlength: 100,
        },

        // Stored as 10 digits. Strip spaces, hyphens and +91 in the
        // controller before saving, so lookups by phone always match.
        phone: {
            type: String,
            required: [true, "Customer phone number is required"],
            trim: true,
            match: [/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"],
        },

        email: {
            type: String,
            trim: true,
            lowercase: true,
            maxlength: [100, "Email cannot exceed 100 characters"],
            default: "",
        },

        gender: {
            type: String,
            enum: ["", "Female", "Male", "Other", "Prefer not to say"],
            default: "",
        },

        dateOfBirth: {
            type: Date,
            default: null,
        },

        city: {
            type: String,
            trim: true,
            default: "",
        },

        state: {
            type: String,
            trim: true,
            default: "",
        },

        pincode: {
            type: String,
            trim: true,
            default: "",
            validate: {
                validator: (value) => !value || /^\d{6}$/.test(value),
                message: "Enter a valid 6-digit pincode",
            },
        },

        specialOccasions: {
            type: [specialOccasionSchema],
            default: [],
        },

        notes: {
            type: String,
            trim: true,
            maxlength: 500,
            default: "",
        },

                // Keys like "2027-04-15|Birthday" for reminders already sent, so a
        // deleted notification doesn't come back. Set by the server only.
        remindersSent: {
            type: [String],
            default: [],
        },

        isActive: {
            type: Boolean,
            default: true,
            index: true,
        },
    },
    {
        timestamps: true,
        versionKey: false,
    }
);

customerSchema.index(
    { owner: 1, phone: 1 },
    { unique: true, partialFilterExpression: { isActive: true } }
);

const Customer = mongoose.model("Customer", customerSchema);

export default Customer;