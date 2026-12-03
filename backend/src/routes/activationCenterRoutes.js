const express = require("express");
const router = express.Router();

// `data` holds the applicant's password hash; never send it to the browser.
router.use((req, res, next) => {
  const send = res.json.bind(res);
  res.json = (body) =>
    send(JSON.parse(JSON.stringify(body ?? null, (key, value) =>
      key === "password" || key === "confirmPassword" ? undefined : value)));
  next();
});


const controller = require("../controllers/activationCenterController");

router.get("/dropdowns", controller.getDropdowns);
router.get("/summary", controller.getSummary);

router.get("/:type/export", controller.exportRequests);
router.post("/:type/bulk-approve", controller.bulkApprove);
router.post("/:type/bulk-reject", controller.bulkReject);

router.get("/:type", controller.getRequests);
router.post("/:type", controller.createRequest);

router.patch("/:type/:id/approve", controller.approveRequest);
router.patch("/:type/:id/reject", controller.rejectRequest);

module.exports = router;