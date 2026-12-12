import Order from "../models/Order.js";
import Product from "../models/Product.js";
import ApiResponse from "../utils/api-response.js";
import ApiError from "../utils/api-error.js";
import asyncHandler from "../utils/asyncHandler.js";
import generateSequence from "../utils/generateSequence.js";
import { maybeCreateLowStockNotification } from "./product.controller.js";
import { findOrCreateCustomer } from "../utils/customerSync.js";

/*
----------------------------------------
Helper: Validate Customer Contact (phone + email)
Keep these rules in sync with CreateOrderModal.jsx.
----------------------------------------
*/

const PHONE_MAX_LENGTH = 20;
const EMAIL_MAX_LENGTH = 100;

// 10-digit Indian mobile number (starts with 6-9), optional +91 prefix.
// Spaces and hyphens are ignored before this is checked.
const PHONE_REGEX = /^(\+91)?[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const validateCustomerContact = (customer) => {

    const phone = String(customer.phone ?? "").trim();
    const email = String(customer.email ?? "").trim();

    if (!phone) {
        throw new ApiError(400, "Customer phone number is required.");
    }

    if (phone.length > PHONE_MAX_LENGTH) {
        throw new ApiError(
            400,
            `Phone number cannot exceed ${PHONE_MAX_LENGTH} characters.`
        );
    }

    if (!PHONE_REGEX.test(phone.replace(/[\s-]/g, ""))) {
        throw new ApiError(
            400,
            "Enter a valid 10-digit mobile number (optionally starting with +91)."
        );
    }

    if (!email) {
        throw new ApiError(400, "Customer email is required.");
    }

    if (email.length > EMAIL_MAX_LENGTH) {
        throw new ApiError(
            400,
            `Email cannot exceed ${EMAIL_MAX_LENGTH} characters.`
        );
    }

    if (!EMAIL_REGEX.test(email)) {
        throw new ApiError(
            400,
            "Enter a valid email address, like name@example.com."
        );
    }
};

/*
----------------------------------------
Helper: Build Order Items (fetch products, validate stock, reduce stock)
----------------------------------------
*/

const buildOrderItemsAndReduceStock = async (items, ownerId) => {

    if (!Array.isArray(items) || items.length === 0) {
        throw new ApiError(400, "At least one product is required.");
    }

    const orderItems = [];
    const reducedSoFar = [];

    try {
        for (const item of items) {

            const { productId, quantity } = item;

            const numericQuantity = Number(quantity);

            if (!productId || !quantity || isNaN(numericQuantity) || numericQuantity < 1) {
                throw new ApiError(400, "Invalid product or quantity provided.");
            }

            // Check stock and reduce it in ONE database step, so two orders
            // placed at the same moment can't both take the last units.
            const product = await Product.findOneAndUpdate(
                {
                    _id: productId,
                    owner: ownerId,
                    isActive: true,
                    stockQuantity: { $gte: numericQuantity },
                },
                { $inc: { stockQuantity: -numericQuantity } },
                { returnDocument: "after" }
            );

            if (!product) {
                // Find out why it failed: missing product, or not enough stock
                const existing = await Product.findOne({
                    _id: productId,
                    owner: ownerId,
                    isActive: true,
                });

                if (!existing) {
                    throw new ApiError(404, `Product not found for id ${productId}.`);
                }

                throw new ApiError(
                    400,
                    `Insufficient stock for ${existing.name}. Available: ${existing.stockQuantity}`
                );
            }

            reducedSoFar.push({ productId: product._id, quantity: numericQuantity });

            const lineTotal = product.sellingPrice * numericQuantity;

            orderItems.push({
                productId: product._id,
                sku: product.sku,
                name: product.name,
                category: product.category,
                imageUrl: product.images?.[0]?.url || "",
                quantity: numericQuantity,
                costPrice: product.costPrice,
                priceAtSale: product.sellingPrice,
                lineTotal,
            });
        }

        return orderItems;

    } catch (error) {
        // Manual rollback: restore stock for everything reduced before the failure
        for (const reduced of reducedSoFar) {
            await Product.findOneAndUpdate(
                { _id: reduced.productId, owner: ownerId },
                { $inc: { stockQuantity: reduced.quantity } },
                { returnDocument: "after" }
            );
        }
        throw error;
    }
};

/*
----------------------------------------
Helper: Low-stock notifications after an order
(called only AFTER the order is saved, so a failed
order never leaves behind a false alert)
----------------------------------------
*/

const notifyLowStock = async (orderItems, ownerId) => {
    for (const item of orderItems) {
        const product = await Product.findById(item.productId);
        if (product) {
            await maybeCreateLowStockNotification(product, ownerId);
        }
    }
};
/*
----------------------------------------
Helper: Restore Stock
----------------------------------------
*/

const restoreStock = async (items, ownerId) => {

    for (const item of items) {
        await Product.findOneAndUpdate(
            {
                _id: item.productId,
                owner: ownerId,
            },
            {
                $inc: { stockQuantity: item.quantity },
            },
            { returnDocument: "after" }
        );
    }
};

/*
----------------------------------------
Helper: Compute Financials
----------------------------------------
*/

const computeFinancials = (orderItems, discount = 0, tax = 0, amountPaid = 0) => {

    const subtotal = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);

    const safeDiscount = Number(discount) || 0;
    const safeTax = Number(tax) || 0;

    if (safeDiscount < 0) {
        throw new ApiError(400, "Discount cannot be negative.");
    }

    if (safeTax < 0) {
        throw new ApiError(400, "Tax cannot be negative.");
    }

    const totalAmount = subtotal - safeDiscount + safeTax;

    if (totalAmount < 0) {
        throw new ApiError(400, "Discount cannot exceed subtotal and tax.");
    }

    const safeAmountPaid = Number(amountPaid) || 0;

    if (safeAmountPaid < 0) {
        throw new ApiError(400, "Amount paid cannot be negative.");
    }

    if (safeAmountPaid > totalAmount) {
        throw new ApiError(400, "Amount paid cannot exceed total amount.");
    }

    const remainingAmount = totalAmount - safeAmountPaid;

    let paymentStatus = "Unpaid";
    if (safeAmountPaid > 0 && safeAmountPaid < totalAmount) {
        paymentStatus = "Partially Paid";
    } else if (safeAmountPaid === totalAmount && totalAmount > 0) {
        paymentStatus = "Fully Settled";
    } else if (totalAmount === 0 && safeAmountPaid === 0) {
        paymentStatus = "Fully Settled";
    }

    return {
        subtotal,
        discount: safeDiscount,
        tax: safeTax,
        totalAmount,
        amountPaid: safeAmountPaid,
        remainingAmount,
        paymentStatus,
    };
};

/*
----------------------------------------
Create Order
----------------------------------------
*/

export const createOrder = asyncHandler(async (req, res) => {

    const {
        customer,
        items,
        discount,
        tax,
        payment,
        shipment,
        orderDate,
        deliveryDate,
        orderStatus,
        notes,
        source,
    } = req.body;

    if (!customer || !customer.name || !customer.phone || !customer.email) {
        throw new ApiError(400, "Customer name, phone and email are required.");
    }

    // Format + max-length checks, before any stock is touched
    validateCustomerContact(customer);

    if (!orderDate) {
        throw new ApiError(400, "Order date is required.");
    }

    const initialStatus = orderStatus || "Active";
    if (
        (initialStatus === "Shipped" || initialStatus === "Closed") &&
        !shipment?.trackingNumber
    ) {
        throw new ApiError(
            400,
            "Tracking number is required for shipped or closed orders."
        );
    }

    // Stock is reduced first; if anything below fails, we manually restore it.
    const orderItems = await buildOrderItemsAndReduceStock(items, req.user._id);

    try {
        const financials = computeFinancials(
            orderItems,
            discount,
            tax,
            payment?.amountPaid
        );

        const orderNumber = await generateSequence("order", "ORD");

        const order = await Order.create({
            owner: req.user._id,
            orderNumber,
            customer,
            items: orderItems,
            subtotal: financials.subtotal,
            discount: financials.discount,
            tax: financials.tax,
            totalAmount: financials.totalAmount,
            payment: {
                status: financials.paymentStatus,
                method: payment?.method || "N/A",
                amountPaid: financials.amountPaid,
                remainingAmount: financials.remainingAmount,
            },
            shipment: shipment || {},
            orderDate,
            deliveryDate: deliveryDate || null,
            orderStatus: orderStatus || "Active",
            notes: notes || "",
            source: source || "Other",
        });

                // Link the order to a customer (created on their first order).
        // The order is already saved, so a problem here must not fail it.
        try {
            const linkedCustomer = await findOrCreateCustomer(
                req.user._id,
                order.customer,
                order.orderDate
            );

            if (linkedCustomer) {
                await Order.updateOne(
                    { _id: order._id },
                    { $set: { customerId: linkedCustomer._id } }
                );
                order.customerId = linkedCustomer._id;
            }
        } catch (linkError) {
            console.error("Could not link order to customer:", linkError);
        }

        await notifyLowStock(orderItems, req.user._id).catch(console.error);

        return res.status(201).json(
            new ApiResponse(
                201,
                order,
                "Order created successfully."
            )
        );

    } catch (error) {
        // Order creation failed after stock was already reduced — restore it.
        await restoreStock(orderItems, req.user._id);
        throw error;
    }
});

/*
----------------------------------------
Get All Orders
----------------------------------------
*/

export const getAllOrders = asyncHandler(async (req, res) => {

    const orders = await Order.find({
        owner: req.user._id,
        isActive: true,
    }).sort({ createdAt: -1 });

    return res.status(200).json(
        new ApiResponse(
            200,
            orders,
            "Orders fetched successfully."
        )
    );
});

/*
----------------------------------------
Get Order By Id
----------------------------------------
*/

export const getOrderById = asyncHandler(async (req, res) => {

    const order = await Order.findOne({
        _id: req.params.id,
        owner: req.user._id,
        isActive: true,
    });

    if (!order) {
        throw new ApiError(404, "Order not found.");
    }

    return res.status(200).json(
        new ApiResponse(
            200,
            order,
            "Order fetched successfully."
        )
    );
});

/*
----------------------------------------
Update Order
----------------------------------------
*/

export const updateOrder = asyncHandler(async (req, res) => {

    const {
        customer,
        items,
        discount,
        tax,
        payment,
        shipment,
        orderDate,
        deliveryDate,
        orderStatus,
        notes,
    } = req.body;

    const order = await Order.findOne({
        _id: req.params.id,
        owner: req.user._id,
        isActive: true,
    });

    if (!order) {
        throw new ApiError(404, "Order not found.");
    }

    if (order.orderStatus === "Closed") {
        throw new ApiError(400, "Closed orders cannot be edited.");
    }

    if (order.orderStatus === "Shipped" && items) {
        throw new ApiError(
            400,
            "Only tracking and status can be updated for shipped orders."
        );
    }

    // Only checked when the request actually sends customer details,
    // and before any stock is touched.
    if (customer) {
        validateCustomerContact(customer);
    }

    const nextStatus = orderStatus || order.orderStatus;
    const nextTrackingNumber =
        shipment?.trackingNumber !== undefined
            ? shipment.trackingNumber
            : order.shipment?.trackingNumber;

    if ((nextStatus === "Shipped" || nextStatus === "Closed") && !nextTrackingNumber) {
        throw new ApiError(
            400,
            "Tracking number is required for shipped or closed orders."
        );
    }

    let orderItems = order.items;
    const previousItems = order.items.map((item) => ({
        productId: item.productId,
        quantity: item.quantity,
    }));
    let oldStockRestored = false;
    let newStockReduced = false;

    try {
        if (items && order.orderStatus === "Active") {

            // Restore stock for previous items first
            await restoreStock(previousItems, req.user._id);
            oldStockRestored = true;

            // Validate and reduce stock for new items
            // (buildOrderItemsAndReduceStock rolls back its own partial reductions on failure)
            orderItems = await buildOrderItemsAndReduceStock(items, req.user._id);
            newStockReduced = true;
        }

        const financials = computeFinancials(
            orderItems,
            discount !== undefined ? discount : order.discount,
            tax !== undefined ? tax : order.tax,
            payment?.amountPaid !== undefined
                ? payment.amountPaid
                : order.payment.amountPaid
        );

                if (customer) {
            order.customer = customer;

            // Phone may have changed, so re-link to the right customer
            try {
                const linkedCustomer = await findOrCreateCustomer(
                    req.user._id,
                    customer,
                    order.orderDate
                );
                order.customerId = linkedCustomer ? linkedCustomer._id : null;
            } catch (linkError) {
                console.error("Could not link order to customer:", linkError);
            }
        }

        order.items = orderItems;
        order.subtotal = financials.subtotal;
        order.discount = financials.discount;
        order.tax = financials.tax;
        order.totalAmount = financials.totalAmount;

        order.payment = {
            status: financials.paymentStatus,
            method: payment?.method || order.payment.method,
            amountPaid: financials.amountPaid,
            remainingAmount: financials.remainingAmount,
        };

        if (shipment) {
            order.shipment = { ...order.shipment?.toObject?.(), ...shipment };
        }

        if (orderDate) {
            order.orderDate = orderDate;
        }

        if (deliveryDate !== undefined) {
            order.deliveryDate = deliveryDate;
        }

        if (orderStatus) {
            order.orderStatus = orderStatus;
        }

        if (notes !== undefined) {
            order.notes = notes;
        }

        await order.save();

        if (newStockReduced) {
            await notifyLowStock(orderItems, req.user._id).catch(console.error);
        }

        return res.status(200).json(
            new ApiResponse(
                200,
                order,
                "Order updated successfully."
            )
        );

    } catch (error) {
        // New items' stock was taken -> give it back
        if (newStockReduced) {
            await restoreStock(orderItems, req.user._id);
        }

        // Old items' stock was given back, but the order still has them -> take it out again
        if (oldStockRestored) {
            await Product.bulkWrite(
                previousItems.map((item) => ({
                    updateOne: {
                        filter: { _id: item.productId, owner: req.user._id },
                        update: { $inc: { stockQuantity: -item.quantity } },
                    },
                }))
            );
        }

        throw error;
    }
});

/*
----------------------------------------
Soft Delete Order
----------------------------------------
*/

export const deleteOrder = asyncHandler(async (req, res) => {

    const order = await Order.findOne({
        _id: req.params.id,
        owner: req.user._id,
        isActive: true,
    });

    if (!order) {
        throw new ApiError(404, "Order not found.");
    }

    if (order.orderStatus === "Shipped" || order.orderStatus === "Closed") {
        throw new ApiError(
            400,
            "Shipped or closed orders cannot be deleted."
        );
    }

    await restoreStock(order.items, req.user._id);

    try {
        order.isActive = false;
        await order.save();

        return res.status(200).json(
            new ApiResponse(
                200,
                null,
                "Order deleted successfully."
            )
        );

    } catch (error) {
        // Soft delete failed after stock was restored — reduce it back.
        const rollbackItems = order.items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
        }));

        await Product.bulkWrite(
            rollbackItems.map((item) => ({
                updateOne: {
                    filter: { _id: item.productId, owner: req.user._id },
                    update: { $inc: { stockQuantity: -item.quantity } },
                },
            }))
        );

        throw error;
    }
});

/*
----------------------------------------
Get Recent Orders (latest 4)
----------------------------------------
*/

export const getRecentOrders = asyncHandler(async (req, res) => {

    const orders = await Order.find({
        owner: req.user._id,
        isActive: true,
    })
        .sort({ createdAt: -1 })
        .limit(4);

    return res.status(200).json(
        new ApiResponse(
            200,
            orders,
            "Recent orders fetched successfully."
        )
    );
});