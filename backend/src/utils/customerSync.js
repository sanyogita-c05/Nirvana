import Customer from "../models/Customer.js";
import Order from "../models/Order.js";

const PHONE_REGEX = /^[6-9]\d{9}$/;

// "+91 98765-43210", "919876543210" and "9876543210" all become "9876543210"
export const normalizePhone = (value) => {
    let phone = String(value ?? "").replace(/[\s-]/g, "");

    if (phone.startsWith("+91")) {
        phone = phone.slice(3);
    } else if (phone.length === 12 && phone.startsWith("91")) {
        phone = phone.slice(2);
    }

    return phone;
};

/*
----------------------------------------
Find the active customer with this phone, or create one.
Returns null if the order's phone can't be turned into a valid
10-digit number (e.g. very old data), so the order is just left unlinked.

`since` is used as "customer since" for a newly created customer.
----------------------------------------
*/

export const findOrCreateCustomer = async (ownerId, orderCustomer, since) => {

    const phone = normalizePhone(orderCustomer?.phone);

    if (!PHONE_REGEX.test(phone)) {
        return null;
    }

    const email = String(orderCustomer.email ?? "").trim().toLowerCase();
    const city = String(orderCustomer.city ?? "").trim();

    let customer = await Customer.findOne({
        owner: ownerId,
        phone,
        isActive: true,
    });

    if (customer) {
        // The customer page is the source of truth: only fill in blanks
        let changed = false;

        if (!customer.email && email) {
            customer.email = email;
            changed = true;
        }

        if (!customer.city && city) {
            customer.city = city;
            changed = true;
        }

        if (changed) {
            await customer.save();
        }

        return customer;
    }

    try {
        customer = await Customer.create({
            owner: ownerId,
            name: String(orderCustomer.name ?? "").trim(),
            phone,
            email,
            city,
            ...(since ? { createdAt: since } : {}),
        });

        return customer;

    } catch (error) {
        // Two orders for the same new customer at the same moment:
        // the other request created them first, so just use that one.
        if (error.code === 11000) {
            return Customer.findOne({ owner: ownerId, phone, isActive: true });
        }

        throw error;
    }
};

/*
----------------------------------------
Create + link customers for every order that isn't linked yet.
Orders are processed oldest first, so "customer since" becomes
the date of the customer's first order.
----------------------------------------
*/

export const syncCustomersFromOrders = async (ownerId) => {

    const unlinkedOrders = await Order.find({
        owner: ownerId,
        isActive: true,
        customerId: null, // matches orders saved before this field existed too
    })
        .sort({ orderDate: 1 })
        .select("customer orderDate");

    if (unlinkedOrders.length === 0) {
        return;
    }

    const customersByPhone = new Map();
    const updates = [];

    for (const order of unlinkedOrders) {

        const phone = normalizePhone(order.customer?.phone);

        let customer = customersByPhone.get(phone);

        if (customer === undefined) {
            customer = await findOrCreateCustomer(
                ownerId,
                order.customer,
                order.orderDate
            );
            customersByPhone.set(phone, customer);
        }

        if (customer) {
            updates.push({
                updateOne: {
                    filter: { _id: order._id },
                    update: { $set: { customerId: customer._id } },
                },
            });
        }
    }

    if (updates.length > 0) {
        await Order.bulkWrite(updates);
    }
};