const express = require("express");

const router = express.Router();

const {
    getBranches,
    getBranchById,
    createBranch,
    updateBranch,
    deleteBranch
} = require("../controllers/branchController");


// GET all branches
// Search:
// /api/branches?search=Chennai
//
// Status:
// /api/branches?status=Active
//
// Both:
// /api/branches?search=Chennai&status=Active

router.get(
    "/",
    getBranches
);


// CREATE
router.post(
    "/",
    createBranch
);


// GET ONE
router.get(
    "/:id",
    getBranchById
);


// UPDATE
router.put(
    "/:id",
    updateBranch
);


// DELETE
router.delete(
    "/:id",
    deleteBranch
);


module.exports = router;