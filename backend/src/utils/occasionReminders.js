import Customer from "../models/Customer.js";
import Notification from "../models/Notification.js";

const REMIND_DAYS_BEFORE = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

// ownerId -> "YYYY-MM-DD" of the last finished check. The Topbar polls
// notifications every 30 seconds, so this keeps it to one scan per day.
// It resets when the server restarts, which is harmless.
const lastCheckedOn = new Map();

// ownerId -> running check, so two requests at the same moment
// (Topbar + Notifications page) don't both create the same reminders.
const runningChecks = new Map();

const toKeyDate = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

// Next time this day/month comes round, counting today.
const getNextOccurrence = (value, today) => {
    const source = new Date(value);
    if (isNaN(source.getTime())) return null;

    // Dates are saved as UTC midnight ("1990-04-15" -> 1990-04-15T00:00Z),
    // so read the day and month in UTC to avoid timezone shifts.
    const month = source.getUTCMonth();
    const day = source.getUTCDate();

    const build = (year) => {
        // 29 Feb falls on 28 Feb in non-leap years
        const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
        return new Date(year, month, Math.min(day, lastDayOfMonth));
    };

    let next = build(today.getFullYear());
    if (next < today) {
        next = build(today.getFullYear() + 1);
    }

    return next;
};

// Special occasions, plus date of birth as a birthday if no
// Birthday occasion was added separately.
const getOccasions = (customer) => {
    const occasions = (customer.specialOccasions || []).map((o) => ({
        name: o.name || o.type,
        date: o.date,
    }));

    const hasBirthday = occasions.some(
        (o) => String(o.name).trim().toLowerCase() === "birthday"
    );

    if (customer.dateOfBirth && !hasBirthday) {
        occasions.push({ name: "Birthday", date: customer.dateOfBirth });
    }

    return occasions;
};

const describeWhen = (daysLeft) => {
    if (daysLeft === 0) return "today";
    if (daysLeft === 1) return "tomorrow";
    return `in ${daysLeft} days`;
};

const runCheck = async (ownerId) => {

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const todayKey = toKeyDate(today);
    const ownerKey = String(ownerId);

    if (lastCheckedOn.get(ownerKey) === todayKey) {
        return;
    }

    const customers = await Customer.find({
        owner: ownerId,
        isActive: true,
        $or: [
            { "specialOccasions.0": { $exists: true } },
            { dateOfBirth: { $ne: null } },
        ],
    }).select("name dateOfBirth specialOccasions remindersSent");

    // Forget reminders for occasions more than a year old
    const cutoffKey = toKeyDate(new Date(today.getTime() - 366 * DAY_MS));

    for (const customer of customers) {

        const sentKeys = customer.remindersSent || [];
        const newKeys = [];

        for (const occasion of getOccasions(customer)) {

            const next = getNextOccurrence(occasion.date, today);
            if (!next) continue;

            const daysLeft = Math.round((next - today) / DAY_MS);
            if (daysLeft > REMIND_DAYS_BEFORE) continue;

            const key = `${toKeyDate(next)}|${occasion.name}`;
            if (sentKeys.includes(key) || newKeys.includes(key)) continue;

            const dateText = next.toLocaleDateString("en-IN", {
                day: "numeric",
                month: "long",
            });

            await Notification.create({
                owner: ownerId,
                type: "special_occasion",
                icon: "Gift",
                title: `Upcoming ${occasion.name}`,
                message: `${customer.name}'s ${occasion.name} is ${describeWhen(daysLeft)}, on ${dateText}.`,
                tag: "New",
                category: "Customers",
                relatedCustomer: customer._id,
            });

            newKeys.push(key);
        }

        if (newKeys.length > 0) {
            await Customer.updateOne(
                { _id: customer._id },
                {
                    $set: {
                        remindersSent: [
                            ...sentKeys.filter((k) => k.slice(0, 10) >= cutoffKey),
                            ...newKeys,
                        ],
                    },
                }
            );
        }
    }

    // Only marked done if the whole check succeeded; otherwise it retries
    lastCheckedOn.set(ownerKey, todayKey);
};

export const checkOccasionReminders = (ownerId) => {
    const ownerKey = String(ownerId);

    if (!runningChecks.has(ownerKey)) {
        runningChecks.set(
            ownerKey,
            runCheck(ownerId).finally(() => runningChecks.delete(ownerKey))
        );
    }

    return runningChecks.get(ownerKey);
};

// Call after a customer is added or edited, so a new occasion in the
// next 7 days is picked up straight away instead of tomorrow.
export const resetOccasionCheck = (ownerId) => {
    lastCheckedOn.delete(String(ownerId));
};