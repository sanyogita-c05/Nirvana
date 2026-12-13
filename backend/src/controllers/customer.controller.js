import Customer from "../models/Customer.js";
import ApiResponse from "../utils/api-response.js";
import ApiError from "../utils/api-error.js";
import asyncHandler from "../utils/asyncHandler.js";
import { normalizePhone, syncCustomersFromOrders } from "../utils/customerSync.js";
import { resetOccasionCheck } from "../utils/occasionReminders.js";

/*
----------------------------------------
Helpers
----------------------------------------
*/

const EMAIL_MAX_LENGTH = 100;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_REGEX = /^[6-9]\d{9}$/;

// Fields a client is allowed to set. owner, isActive and timestamps
// are controlled by the server only.
const ALLOWED_FIELDS = [
    "name",
    "phone",
    "email",
    "gender",
    "dateOfBirth",
    "city",
    "state",
    "pincode",
    "specialOccasions",
    "notes",
];


const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Picks and cleans only the fields present in the request body,
// so the same helper works for create and for partial updates.
const buildCustomerFields = (body = {}) => {

    const input = { ...body };

    // The Add Customer form sends `fullName`; the model uses `name`.
    if (input.fullName !== undefined && input.name === undefined) {
        input.name = input.fullName;
    }

    const fields = {};

    for (const key of ALLOWED_FIELDS) {
        if (input[key] !== undefined) {
            fields[key] = input[key];
        }
    }

    if (fields.name !== undefined) {
        fields.name = String(fields.name ?? "").trim();
    }

    if (fields.phone !== undefined) {
        fields.phone = normalizePhone(fields.phone);

        if (!PHONE_REGEX.test(fields.phone)) {
            throw new ApiError(
                400,
                "Enter a valid 10-digit mobile number (optionally starting with +91)."
            );
        }
    }

    if (fields.email !== undefined) {
        fields.email = String(fields.email ?? "").trim();

        if (fields.email.length > EMAIL_MAX_LENGTH) {
            throw new ApiError(
                400,
                `Email cannot exceed ${EMAIL_MAX_LENGTH} characters.`
            );
        }

        if (fields.email && !EMAIL_REGEX.test(fields.email)) {
            throw new ApiError(
                400,
                "Enter a valid email address, like name@example.com."
            );
        }
    }

    // The form sends "" when no date is picked
    if (fields.dateOfBirth !== undefined && !fields.dateOfBirth) {
        fields.dateOfBirth = null;
    }

    if (fields.specialOccasions !== undefined) {

        if (!Array.isArray(fields.specialOccasions)) {
            throw new ApiError(400, "Special occasions must be a list.");
        }

        fields.specialOccasions = fields.specialOccasions.map((occasion) => {
            const type = ["Birthday", "Anniversary"].includes(occasion?.type)
                ? occasion.type
                : "Other";

            return {
                type,
                // Birthday / Anniversary use their type as the name
                name: String(
                    occasion?.name || (type === "Other" ? "" : type)
                ).trim(),
                date: occasion?.date || null,
            };
        });
    }

    return fields;
};

/*
----------------------------------------
Create Customer
----------------------------------------
*/

export const createCustomer = asyncHandler(async (req, res) => {

    const rawName = req.body.fullName ?? req.body.name;

    if (!String(rawName ?? "").trim()) {
        throw new ApiError(400, "Customer name is required.");
    }

    if (!String(req.body.phone ?? "").trim()) {
        throw new ApiError(400, "Customer phone number is required.");
    }

    const fields = buildCustomerFields(req.body);

    const existing = await Customer.findOne({
        owner: req.user._id,
        phone: fields.phone,
        isActive: true,
    });

    if (existing) {
        throw new ApiError(
            409,
            "A customer with this phone number already exists."
        );
    }

    const customer = await Customer.create({
        ...fields,
        owner: req.user._id,
    });

    resetOccasionCheck(req.user._id);

    return res.status(201).json(
        new ApiResponse(
            201,
            customer,
            "Customer created successfully."
        )
    );
});

/*
----------------------------------------
Get All Customers
Optional: ?search=text  (matches name, phone, email or city)
----------------------------------------
*/

export const getAllCustomers = asyncHandler(async (req, res) => {

    // Pull in customers from orders that aren't linked yet.
    // A sync problem shouldn't stop the customer list from loading.
    await syncCustomersFromOrders(req.user._id).catch(console.error);

    const filter = {
        owner: req.user._id,
        isActive: true,
    };

    const search = String(req.query.search ?? "").trim();

    if (search) {
        const regex = new RegExp(escapeRegex(search), "i");

        filter.$or = [
            { name: regex },
            { phone: regex },
            { email: regex },
            { city: regex },
        ];
    }

    const customers = await Customer.find(filter).sort({ createdAt: -1 });

    return res.status(200).json(
        new ApiResponse(
            200,
            customers,
            "Customers fetched successfully."
        )
    );
});

/*
----------------------------------------
Get Customer By Id
----------------------------------------
*/

export const getCustomerById = asyncHandler(async (req, res) => {

    const customer = await Customer.findOne({
        _id: req.params.id,
        owner: req.user._id,
        isActive: true,
    });

    if (!customer) {
        throw new ApiError(404, "Customer not found.");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            customer,
            "Customer fetched successfully."
        )
    );
});

/*
----------------------------------------
Find Customer By Phone (used to pre-fill the Create Order form)
GET /api/customers/lookup?phone=...
Returns null in `data` when there's no match, instead of a 404,
since "not found" is a normal answer here.
----------------------------------------
*/

export const getCustomerByPhone = asyncHandler(async (req, res) => {

    const phone = normalizePhone(req.query.phone);

    if (!PHONE_REGEX.test(phone)) {
        throw new ApiError(400, "Enter a valid 10-digit mobile number.");
    }

    const customer = await Customer.findOne({
        owner: req.user._id,
        phone,
        isActive: true,
    });

    return res.status(200).json(
        new ApiResponse(
            200,
            customer,
            customer ? "Customer found." : "No customer with this phone number."
        )
    );
});

/*
----------------------------------------
Update Customer
Only the fields sent in the body are changed.
----------------------------------------
*/

export const updateCustomer = asyncHandler(async (req, res) => {

    const customer = await Customer.findOne({
        _id: req.params.id,
        owner: req.user._id,
        isActive: true,
    });

    if (!customer) {
        throw new ApiError(404, "Customer not found.");
    }

    const fields = buildCustomerFields(req.body);

    if (fields.phone && fields.phone !== customer.phone) {

        const clash = await Customer.findOne({
            owner: req.user._id,
            phone: fields.phone,
            isActive: true,
            _id: { $ne: customer._id },
        });

        if (clash) {
            throw new ApiError(
                409,
                "Another customer already uses this phone number."
            );
        }
    }

    customer.set(fields);

    // save() runs the model's validators (name length, pincode, etc.)
    await customer.save();

    resetOccasionCheck(req.user._id);

    return res.status(200).json(
        new ApiResponse(
            200,
            customer,
            "Customer updated successfully."
        )
    );
});

/*
----------------------------------------
Delete Customer (soft delete)
Their past orders keep their own copy of the customer details,
so order history is not affected.
----------------------------------------
*/

export const deleteCustomer = asyncHandler(async (req, res) => {

    const customer = await Customer.findOne({
        _id: req.params.id,
        owner: req.user._id,
        isActive: true,
    });

    if (!customer) {
        throw new ApiError(404, "Customer not found.");
    }

    customer.isActive = false;
    await customer.save();

    return res.status(200).json(
        new ApiResponse(
            200,
            null,
            "Customer deleted successfully."
        )
    );
});