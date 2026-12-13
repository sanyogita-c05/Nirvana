import express from "express";

import protect from "../middleware/auth.middleware.js";

import {
    createCustomer,
    getAllCustomers,
    getCustomerById,
    updateCustomer,
    deleteCustomer,
    getCustomerByPhone,
} from "../controllers/customer.controller.js";

const router = express.Router();

router
    .route("/")
    .post(
        protect,
        createCustomer
    )
    .get(
        protect,
        getAllCustomers
    );

router.get("/lookup", protect, getCustomerByPhone);

router
    .route("/:id")
    .get(
        protect,
        getCustomerById
    )
    .put(
        protect,
        updateCustomer
    )
    .delete(
        protect,
        deleteCustomer
    );

export default router;